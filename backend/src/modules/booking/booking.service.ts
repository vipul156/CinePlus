import { BookingStatus, PaymentStatus, ShowtimeStatus } from "@prisma/client";
import type { Booking, Showtime } from "@prisma/client";
import { prisma } from "@database/prisma.service";
import { bookingRepository } from "@database/repositories/booking.repository";
import { env } from "@config/env";

/**
 * Booking service — seat validation, pricing, and lifecycle management.
 *
 * Seat model: each showtime's screen has a `seats` JSON array (seeded layout:
 * { id: "A1", row: "A", column: 1, type: "Standard"|"Premium"|"VIP", isBlocked, basePrice }).
 * Bookings store selected seats as [{ id, row, column, type, price }].
 * Confirmed bookings mark seats occupied; PENDING bookings hold them until expiry.
 */

export interface SeatInfo {
  id: string;
  row: string;
  column: number;
  type: string;
  price: number;
}

export class BookingError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code: string = "BOOKING_ERROR"
  ) {
    super(message);
    this.name = "BookingError";
  }
}

const SEAT_TYPE_MULTIPLIER: Record<string, number> = {
  Standard: 1.0,
  Premium: 1.5,
  VIP: 2.0,
};

const TAX_RATE = 0.1;

const generateBookingReference = () =>
  `BK-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

const generateQRCode = () =>
  `QR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

interface ScreenSeat {
  id: string;
  row: string;
  column: number;
  type: string;
  basePrice: number;
  isBlocked?: boolean;
}

export class BookingService {
  /**
   * Seat map for a showtime with availability from active bookings + Redis seat locks.
   */
  async getSeatMap(showtimeId: string) {
    const showtime = await prisma.showtime.findUnique({
      where: { id: showtimeId },
      include: { screen: true },
    });
    if (!showtime) {
      throw new BookingError("Showtime not found", 404, "SHOWTIME_NOT_FOUND");
    }
    if (showtime.status !== ShowtimeStatus.ACTIVE) {
      throw new BookingError("This showtime is no longer active", 409, "SHOWTIME_INACTIVE");
    }

    const activeBookings = await prisma.booking.findMany({
      where: {
        showtimeId,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        expiresAt: { gt: new Date() },
      },
      select: { seats: true },
    });

    const takenSeatIds = new Set<string>();
    for (const booking of activeBookings) {
      const seats = booking.seats as unknown as SeatInfo[];
      if (Array.isArray(seats)) {
        seats.forEach((s) => takenSeatIds.add(s.id));
      }
    }

    const screenSeats = (showtime.screen.seats as unknown as ScreenSeat[]) || [];
    const seats = screenSeats.map((seat) => ({
      id: seat.id,
      row: seat.row,
      column: seat.column,
      type: seat.type,
      isBlocked: Boolean(seat.isBlocked),
      isOccupied: takenSeatIds.has(seat.id) || Boolean(seat.isBlocked),
      price: this.round2(seat.basePrice ?? showtime.basePrice),
    }));

    const rows = [...new Set(seats.map((s) => s.row))].sort();
    return {
      showtime: this.toShowtimeDTO(showtime as unknown as Showtime),
      rows,
      seats,
      occupiedSeatIds: [...takenSeatIds],
    };
  }

  /**
   * Create a PENDING booking. Validates seats are free and computes pricing
   * server-side (client amounts are never trusted).
   */
  async createBooking(
    userId: string,
    input: { showtimeId: string; seatIds: string[] }
  ) {
    if (!input.seatIds?.length) {
      throw new BookingError("At least one seat must be selected", 400, "NO_SEATS");
    }
    if (input.seatIds.length > 10) {
      throw new BookingError("Maximum 10 seats per booking", 400, "TOO_MANY_SEATS");
    }

    const showtime = await prisma.showtime.findUnique({
      where: { id: input.showtimeId },
      include: { screen: true },
    });
    if (!showtime) {
      throw new BookingError("Showtime not found", 404, "SHOWTIME_NOT_FOUND");
    }
    if (showtime.status !== ShowtimeStatus.ACTIVE) {
      throw new BookingError("This showtime is no longer active", 409, "SHOWTIME_INACTIVE");
    }
    if (new Date(showtime.startTime) <= new Date()) {
      throw new BookingError("This showtime has already started", 409, "SHOWTIME_STARTED");
    }

    const screenSeats = ((showtime.screen.seats as unknown as ScreenSeat[]) || []) as ScreenSeat[];
    const seatMap = new Map(screenSeats.map((s) => [s.id, s]));

    const requested = [...new Set(input.seatIds)];
    const selectedSeats: SeatInfo[] = [];
    for (const seatId of requested) {
      const seat = seatMap.get(seatId);
      if (!seat) {
        throw new BookingError(`Seat ${seatId} does not exist`, 400, "INVALID_SEAT");
      }
      if (seat.isBlocked) {
        throw new BookingError(`Seat ${seatId} is unavailable`, 409, "SEAT_BLOCKED");
      }

      const type = seat.type || "Standard";
      const multiplier = SEAT_TYPE_MULTIPLIER[type] ?? 1.0;
      selectedSeats.push({
        id: seat.id,
        row: seat.row,
        column: seat.column,
        type,
        price: this.round2(Number(seat.basePrice ?? showtime.basePrice) * multiplier),
      });
    }

    // Reject if any requested seat is already held by an active booking
    const activeBookings = await prisma.booking.findMany({
      where: {
        showtimeId: input.showtimeId,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        expiresAt: { gt: new Date() },
      },
      select: { seats: true, bookingReference: true },
    });
    const takenSeatIds = new Set<string>();
    for (const booking of activeBookings) {
      const seats = booking.seats as unknown as SeatInfo[];
      if (Array.isArray(seats)) seats.forEach((s) => takenSeatIds.add(s.id));
    }
    const conflicts = requested.filter((id) => takenSeatIds.has(id));
    if (conflicts.length > 0) {
      throw new BookingError(
        `Seats already taken: ${conflicts.join(", ")}`,
        409,
        "SEATS_TAKEN"
      );
    }

    const subtotal = this.round2(selectedSeats.reduce((sum, s) => sum + s.price, 0));
    const tax = this.round2(subtotal * TAX_RATE);
    const totalAmount = this.round2(subtotal + tax);
    const expiresAt = new Date(Date.now() + Number(env.BOOKING_EXPIRY_MINUTES) * 60 * 1000);

    const booking = await bookingRepository.create({
      userId,
      showtimeId: input.showtimeId,
      bookingReference: generateBookingReference(),
      seats: selectedSeats,
      seatCount: selectedSeats.length,
      subtotal,
      tax,
      totalAmount,
      qrCode: generateQRCode(),
      expiresAt,
    });

    await prisma.showtime
      .update({
        where: { id: input.showtimeId },
        data: { availableSeats: { decrement: selectedSeats.length } },
      })
      .catch(() => undefined);

    return this.toDTO(await bookingRepository.findByIdWithRelations(booking.id));
  }

  async getUserBookings(userId: string, page = 1, limit = 20) {
    const { bookings, total } = await bookingRepository.findMany(
      { userId },
      page,
      limit
    );
    return {
      bookings: bookings.map((b) => this.toDTO(b)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getBookingById(userId: string, bookingId: string) {
    const booking = await bookingRepository.findByIdWithRelations(bookingId);
    if (!booking || booking.userId !== userId) {
      throw new BookingError("Booking not found", 404, "BOOKING_NOT_FOUND");
    }
    return this.toDTO(booking);
  }

  async getBookingByReference(userId: string, reference: string) {
    const booking = await bookingRepository.findByReference(reference);
    if (!booking || booking.userId !== userId) {
      throw new BookingError("Booking not found", 404, "BOOKING_NOT_FOUND");
    }
    return this.toDTO(await bookingRepository.findByIdWithRelations(booking.id));
  }

  /**
   * Cancel a booking (only PENDING/CONFIRMED, at least 2h before start).
   * Frees the seats and restores showtime availability.
   */
  async cancelBooking(userId: string, bookingId: string, reason?: string) {
    const booking = await bookingRepository.findById(bookingId);
    if (!booking || booking.userId !== userId) {
      throw new BookingError("Booking not found", 404, "BOOKING_NOT_FOUND");
    }
    if (booking.status === BookingStatus.CANCELLED) {
      throw new BookingError("Booking is already cancelled", 409, "ALREADY_CANCELLED");
    }
    if (booking.status === BookingStatus.EXPIRED) {
      throw new BookingError("Booking has expired", 409, "ALREADY_EXPIRED");
    }

    const showtime = await prisma.showtime.findUnique({
      where: { id: booking.showtimeId },
    });
    if (showtime) {
      const hoursUntil = (new Date(showtime.startTime).getTime() - Date.now()) / 3600000;
      if (hoursUntil < Number(env.BOOKING_CANCELLATION_HOURS)) {
        throw new BookingError(
          `Bookings can only be cancelled at least ${env.BOOKING_CANCELLATION_HOURS}h before showtime`,
          409,
          "CANCELLATION_WINDOW_CLOSED"
        );
      }
    }

    const updated = await bookingRepository.update(bookingId, {
      status: BookingStatus.CANCELLED,
      cancelledAt: new Date(),
      cancellationReason: reason || "Cancelled by user",
      paymentStatus:
        booking.paymentStatus === PaymentStatus.COMPLETED
          ? PaymentStatus.REFUNDED
          : PaymentStatus.PENDING,
    });

    await prisma.showtime
      .update({
        where: { id: booking.showtimeId },
        data: { availableSeats: { increment: booking.seatCount } },
      })
      .catch(() => undefined);

    return this.toDTO(
      await bookingRepository.findByIdWithRelations(updated.id)
    );
  }

  /**
   * Expire stale pending bookings (called by a periodic job or on-demand).
   */
  async expireStalePendingBookings(): Promise<number> {
    const expired = await bookingRepository.findExpiredBookings(100);
    if (expired.length === 0) return 0;

    const result = await bookingRepository.bulkUpdateStatus(
      expired.map((b) => b.id),
      BookingStatus.EXPIRED,
      { cancellationReason: "Payment window expired" }
    );

    // Restore availability
    for (const booking of expired) {
      await prisma.showtime
        .update({
          where: { id: booking.showtimeId },
          data: { availableSeats: { increment: booking.seatCount } },
        })
        .catch(() => undefined);
    }
    return result;
  }

  private round2(n: number): number {
    return Math.round(n * 100) / 100;
  }

  private toShowtimeDTO(showtime: Showtime & { screen?: never }) {
    return {
      id: showtime.id,
      movieId: showtime.movieId,
      screenId: showtime.screenId,
      startTime: showtime.startTime.toISOString(),
      endTime: showtime.endTime.toISOString(),
      basePrice: showtime.basePrice,
      availableSeats: showtime.availableSeats,
      totalSeats: showtime.totalSeats,
      status: showtime.status,
    };
  }

  private toDTO(booking: (Booking & Record<string, any>) | null) {
    if (!booking) return null;
    const showtime = booking.showtime as
      | (Showtime & { movie?: any; screen?: any & { theater?: any } })
      | undefined;

    return {
      id: booking.id,
      bookingReference: booking.bookingReference,
      seats: booking.seats,
      seatCount: booking.seatCount,
      subtotal: booking.subtotal,
      discount: booking.discount,
      tax: booking.tax,
      totalAmount: booking.totalAmount,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      paymentId: booking.paymentId,
      paymentMethod: booking.paymentMethod,
      qrCode: booking.qrCode,
      expiresAt: booking.expiresAt.toISOString(),
      createdAt: booking.createdAt.toISOString(),
      confirmedAt: booking.confirmedAt?.toISOString() ?? null,
      showtime: showtime
        ? {
            id: showtime.id,
            startTime: showtime.startTime.toISOString(),
            endTime: showtime.endTime.toISOString(),
            movie: showtime.movie
              ? {
                  id: showtime.movie.id,
                  title: showtime.movie.title,
                  posterImages: showtime.movie.posterImages,
                  duration: showtime.movie.duration,
                  rating: showtime.movie.rating,
                }
              : null,
            screen: showtime.screen
              ? {
                  id: showtime.screen.id,
                  screenNumber: showtime.screen.screenNumber,
                  screenType: showtime.screen.screenType,
                  theater: showtime.screen.theater
                    ? {
                        id: showtime.screen.theater.id,
                        name: showtime.screen.theater.name,
                        city: showtime.screen.theater.city,
                        address: showtime.screen.theater.address,
                      }
                    : null,
                }
              : null,
          }
        : null,
    };
  }
}

export const bookingService = new BookingService();
