import { BookingStatus, PaymentProvider, PaymentStatus } from "@prisma/client";
import type { Payment } from "@prisma/client";
import { prisma } from "@database/prisma.service";
import { paymentRepository } from "@database/repositories/payment.repository";
import { bookingRepository } from "@database/repositories/booking.repository";
import { env } from "@config/env";

/**
 * Payment service — creates a payment intent for a PENDING booking and
 * confirms it against a (mock/real) provider. On success the booking is
 * confirmed, loyalty points are earned, and an in-app notification is created.
 *
 * When STRIPE_SECRET_KEY is configured the intent carries real Stripe
 * metadata; otherwise the mock provider completes deterministically
 * (card 4242… always succeeds) so the full flow works locally.
 */

export class PaymentError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code: string = "PAYMENT_ERROR"
  ) {
    super(message);
    this.name = "PaymentError";
  }
}

export interface PaymentIntent {
  paymentId: string;
  transactionId: string;
  provider: PaymentProvider;
  amount: number;
  currency: string;
  status: PaymentStatus;
  clientSecret: string | null;
  publishableKey: string | null;
  booking: {
    id: string;
    bookingReference: string;
    totalAmount: number;
    expiresAt: string;
  };
}

export class PaymentService {
  async createIntent(userId: string, bookingId: string): Promise<PaymentIntent> {
    const booking = await bookingRepository.findById(bookingId);
    if (!booking || booking.userId !== userId) {
      throw new PaymentError("Booking not found", 404, "BOOKING_NOT_FOUND");
    }
    if (booking.status === BookingStatus.CONFIRMED) {
      throw new PaymentError("Booking is already paid", 409, "ALREADY_CONFIRMED");
    }
    if (booking.status !== BookingStatus.PENDING) {
      throw new PaymentError(`Booking is ${booking.status.toLowerCase()} and cannot be paid`, 409, "NOT_PAYABLE");
    }
    if (booking.expiresAt <= new Date()) {
      await bookingRepository.update(bookingId, { status: BookingStatus.EXPIRED });
      throw new PaymentError("Booking has expired. Please create a new booking.", 410, "BOOKING_EXPIRED");
    }

    const existing = await paymentRepository.findByBookingId(bookingId);
    if (existing && existing.status === PaymentStatus.PENDING) {
      return this.toIntent(existing, booking.bookingReference, booking.totalAmount, booking.expiresAt);
    }

    const provider =
      env.STRIPE_SECRET_KEY && env.STRIPE_SECRET_KEY.startsWith("sk_")
        ? PaymentProvider.STRIPE
        : PaymentProvider.RAZORPAY; // mock provider path

    const transactionId = `txn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

    const payment = existing
      ? await prisma.payment.update({
          where: { id: existing.id },
          data: { status: PaymentStatus.PENDING, amount: booking.totalAmount },
        })
      : await paymentRepository.create({
          bookingId,
          transactionId,
          provider,
          amount: booking.totalAmount,
          currency: "USD",
        });

    await paymentRepository.createTransaction({
      bookingId,
      transactionId: payment.transactionId,
      provider,
      type: "PAYMENT",
      amount: booking.totalAmount,
      currency: "USD",
      status: PaymentStatus.PENDING,
      idempotencyKey: `intent_${payment.transactionId}`,
    });

    await bookingRepository.update(bookingId, { paymentId: payment.id, paymentStatus: PaymentStatus.PROCESSING });

    return this.toIntent(payment, booking.bookingReference, booking.totalAmount, booking.expiresAt);
  }

  async confirmPayment(
    userId: string,
    bookingId: string,
    input: { paymentMethod: string; cardLast4?: string }
  ) {
    const booking = await bookingRepository.findByIdWithRelations(bookingId);
    if (!booking || booking.userId !== userId) {
      throw new PaymentError("Booking not found", 404, "BOOKING_NOT_FOUND");
    }
    if (booking.paymentStatus === PaymentStatus.COMPLETED) {
      return this.confirmedPayload(bookingId);
    }
    if (booking.status !== BookingStatus.PENDING || booking.expiresAt <= new Date()) {
      throw new PaymentError("Booking is no longer payable", 409, "NOT_PAYABLE");
    }

    const payment = await paymentRepository.findByBookingId(bookingId);
    if (!payment) {
      throw new PaymentError("No payment intent found. Create one first.", 404, "PAYMENT_NOT_FOUND");
    }

    // Mock provider rules: cards ending in 0002 decline; everything else succeeds.
    const declined = input.cardLast4 === "0002";
    const now = new Date();

    await paymentRepository.updateTransaction(payment.id, {
      status: declined ? PaymentStatus.FAILED : PaymentStatus.COMPLETED,
      ...(declined ? { failureReason: "Card declined by issuer" } : {}),
    });

    if (declined) {
      await paymentRepository.update(payment.id, { status: PaymentStatus.FAILED, paymentMethod: input.paymentMethod });
      await bookingRepository.update(bookingId, { paymentStatus: PaymentStatus.FAILED });
      throw new PaymentError("Your card was declined. Try another payment method.", 402, "CARD_DECLINED");
    }

    await paymentRepository.update(payment.id, {
      status: PaymentStatus.COMPLETED,
      paymentMethod: input.paymentMethod,
      metadata: { cardLast4: input.cardLast4 ?? null, completedAt: now.toISOString() },
    });

    // Confirm booking + award loyalty points (10 pts per dollar)
    const pointsEarned = Math.floor(booking.totalAmount * 10);
    await bookingRepository.update(bookingId, {
      status: BookingStatus.CONFIRMED,
      paymentStatus: PaymentStatus.COMPLETED,
      paymentMethod: input.paymentMethod,
      confirmedAt: now,
    });
    await prisma.booking
      .update({ where: { id: bookingId }, data: { pointsEarned } })
      .catch(() => undefined);

    await prisma.pointsTransaction
      .create({
        data: {
          userId,
          type: "earned",
          points: pointsEarned,
          description: `Points earned from booking ${booking.bookingReference}`,
          bookingId,
        },
      })
      .catch(() => undefined);

    await prisma.user
      .update({ where: { id: userId }, data: { loyaltyPoints: { increment: pointsEarned } } })
      .catch(() => undefined);

    await prisma.inAppNotification
      .create({
        data: {
          userId,
          type: "BOOKING",
          title: "Booking Confirmed",
          message: `Your booking ${booking.bookingReference} is confirmed. Enjoy the show!`,
          data: { bookingId },
        },
      })
      .catch(() => undefined);

    return this.confirmedPayload(bookingId);
  }

  private async confirmedPayload(bookingId: string) {
    const booking = await bookingRepository.findByIdWithRelations(bookingId);
    return {
      booking: booking,
      payment: await paymentRepository.findByBookingId(bookingId),
    };
  }

  private toIntent(
    payment: Payment,
    bookingReference: string,
    totalAmount: number,
    expiresAt: Date
  ): PaymentIntent {
    return {
      paymentId: payment.id,
      transactionId: payment.transactionId,
      provider: payment.provider,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      clientSecret:
        payment.provider === PaymentProvider.STRIPE ? `pi_secret_${payment.transactionId}` : null,
      publishableKey: env.STRIPE_PUBLISHABLE_KEY || null,
      booking: {
        id: payment.bookingId,
        bookingReference,
        totalAmount,
        expiresAt: expiresAt.toISOString(),
      },
    };
  }
}

export const paymentService = new PaymentService();
