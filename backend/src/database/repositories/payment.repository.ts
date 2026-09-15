import {
  Prisma,
  Payment,
  Transaction,
  PaymentProvider,
  PaymentStatus,
  TransactionType,
} from "@prisma/client";
import { prisma } from "../prisma.service";

export interface CreatePaymentData {
  bookingId: string;
  transactionId: string;
  provider: PaymentProvider;
  amount: number;
  currency?: string;
  paymentMethod?: string;
  metadata?: any;
}

export interface UpdatePaymentData {
  status?: PaymentStatus;
  paymentMethod?: string;
  refundAmount?: number;
  refundReason?: string;
  metadata?: any;
}

export interface CreateTransactionData {
  bookingId: string;
  transactionId: string;
  provider: string;
  type: TransactionType;
  amount: number;
  currency?: string;
  status: PaymentStatus;
  idempotencyKey: string;
  metadata?: any;
  failureReason?: string;
}

export interface PaymentFilters {
  bookingId?: string;
  provider?: PaymentProvider;
  status?: PaymentStatus;
  startDate?: Date;
  endDate?: Date;
}

export class PaymentRepository {
  /**
   * Create a new payment
   */
  async create(data: CreatePaymentData): Promise<Payment> {
    return prisma.payment.create({
      data: {
        bookingId: data.bookingId,
        transactionId: data.transactionId,
        provider: data.provider,
        amount: data.amount,
        currency: data.currency || "USD",
        paymentMethod: data.paymentMethod,
        metadata: data.metadata,
      },
    });
  }

  /**
   * Find payment by ID
   */
  async findById(id: string): Promise<Payment | null> {
    return prisma.payment.findUnique({
      where: { id },
    });
  }

  /**
   * Find payment by booking ID
   */
  async findByBookingId(bookingId: string): Promise<Payment | null> {
    return prisma.payment.findUnique({
      where: { bookingId },
    });
  }

  /**
   * Find payment by transaction ID
   */
  async findByTransactionId(transactionId: string): Promise<Payment | null> {
    return prisma.payment.findUnique({
      where: { transactionId },
    });
  }

  /**
   * Update payment
   */
  async update(id: string, data: UpdatePaymentData): Promise<Payment> {
    return prisma.payment.update({
      where: { id },
      data,
    });
  }

  /**
   * Find payments with filters and pagination
   */
  async findMany(
    filters: PaymentFilters,
    page: number = 1,
    limit: number = 20
  ): Promise<{ payments: Payment[]; total: number }> {
    const where: Prisma.PaymentWhereInput = {};

    if (filters.bookingId) {
      where.bookingId = filters.bookingId;
    }

    if (filters.provider) {
      where.provider = filters.provider;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.createdAt.lte = filters.endDate;
      }
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          booking: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              showtime: {
                include: {
                  movie: {
                    select: {
                      id: true,
                      title: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.payment.count({ where }),
    ]);

    return { payments, total };
  }

  /**
   * Get payment statistics for date range
   */
  async getPaymentStats(startDate: Date, endDate: Date) {
    const payments = await prisma.payment.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: PaymentStatus.COMPLETED,
      },
      select: {
        amount: true,
        provider: true,
        paymentMethod: true,
        refundAmount: true,
      },
    });

    const totalPayments = payments.length;
    const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
    const totalRefunds = payments.reduce((sum, payment) => sum + (payment.refundAmount || 0), 0);
    const netRevenue = totalAmount - totalRefunds;

    // Group by provider
    const revenueByProvider = payments.reduce(
      (acc, payment) => {
        const provider = payment.provider;
        acc[provider] = (acc[provider] || 0) + payment.amount;
        return acc;
      },
      {} as Record<string, number>
    );

    // Group by payment method
    const revenueByMethod = payments.reduce(
      (acc, payment) => {
        const method = payment.paymentMethod || "unknown";
        acc[method] = (acc[method] || 0) + payment.amount;
        return acc;
      },
      {} as Record<string, number>
    );

    return {
      totalPayments,
      totalAmount,
      totalRefunds,
      netRevenue,
      averagePaymentAmount: totalPayments > 0 ? totalAmount / totalPayments : 0,
      revenueByProvider,
      revenueByMethod,
    };
  }

  /**
   * Count payments by status
   */
  async countByStatus(status: PaymentStatus): Promise<number> {
    return prisma.payment.count({
      where: { status },
    });
  }

  // ============================================================================
  // Transaction Management
  // ============================================================================

  /**
   * Create a new transaction
   */
  async createTransaction(data: CreateTransactionData): Promise<Transaction> {
    return prisma.transaction.create({
      data: {
        bookingId: data.bookingId,
        transactionId: data.transactionId,
        provider: data.provider,
        type: data.type,
        amount: data.amount,
        currency: data.currency || "USD",
        status: data.status,
        idempotencyKey: data.idempotencyKey,
        metadata: data.metadata,
        failureReason: data.failureReason,
      },
    });
  }

  /**
   * Find transaction by ID
   */
  async findTransactionById(id: string): Promise<Transaction | null> {
    return prisma.transaction.findUnique({
      where: { id },
    });
  }

  /**
   * Find transaction by transaction ID
   */
  async findTransactionByTransactionId(transactionId: string): Promise<Transaction | null> {
    return prisma.transaction.findUnique({
      where: { transactionId },
    });
  }

  /**
   * Find transaction by idempotency key
   */
  async findTransactionByIdempotencyKey(idempotencyKey: string): Promise<Transaction | null> {
    return prisma.transaction.findUnique({
      where: { idempotencyKey },
    });
  }

  /**
   * Update transaction
   */
  async updateTransaction(id: string, data: Partial<CreateTransactionData>): Promise<Transaction> {
    return prisma.transaction.update({
      where: { id },
      data,
    });
  }

  /**
   * Find transactions by booking ID
   */
  async findTransactionsByBookingId(bookingId: string): Promise<Transaction[]> {
    return prisma.transaction.findMany({
      where: { bookingId },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Get failed transactions
   */
  async getFailedTransactions(limit: number = 100): Promise<Transaction[]> {
    return prisma.transaction.findMany({
      where: {
        status: PaymentStatus.FAILED,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        booking: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Get transaction statistics
   */
  async getTransactionStats(startDate: Date, endDate: Date) {
    const transactions = await prisma.transaction.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        type: true,
        amount: true,
        status: true,
        provider: true,
      },
    });

    const totalTransactions = transactions.length;
    const successfulTransactions = transactions.filter(
      (t) => t.status === PaymentStatus.COMPLETED
    ).length;
    const failedTransactions = transactions.filter((t) => t.status === PaymentStatus.FAILED).length;

    const successRate =
      totalTransactions > 0 ? (successfulTransactions / totalTransactions) * 100 : 0;

    // Group by type
    const transactionsByType = transactions.reduce(
      (acc, transaction) => {
        const type = transaction.type;
        if (!acc[type]) {
          acc[type] = { count: 0, amount: 0 };
        }
        acc[type].count++;
        acc[type].amount += transaction.amount;
        return acc;
      },
      {} as Record<string, { count: number; amount: number }>
    );

    return {
      totalTransactions,
      successfulTransactions,
      failedTransactions,
      successRate: Math.round(successRate * 100) / 100,
      transactionsByType,
    };
  }

  // ============================================================================
  // Promo Code Management
  // ============================================================================

  /**
   * Find promo code by code
   */
  async findPromoCodeByCode(code: string) {
    return prisma.promoCode.findUnique({
      where: { code },
    });
  }

  /**
   * Validate promo code
   */
  async validatePromoCode(code: string): Promise<boolean> {
    const promoCode = await this.findPromoCodeByCode(code);

    if (!promoCode) {
      return false;
    }

    const now = new Date();

    return (
      promoCode.isActive &&
      promoCode.validFrom <= now &&
      promoCode.validUntil >= now &&
      (promoCode.usageLimit === null || promoCode.usageCount < promoCode.usageLimit)
    );
  }

  /**
   * Increment promo code usage
   */
  async incrementPromoCodeUsage(code: string) {
    return prisma.promoCode.update({
      where: { code },
      data: {
        usageCount: { increment: 1 },
      },
    });
  }

  /**
   * Get active promo codes
   */
  async getActivePromoCodes() {
    const now = new Date();

    return prisma.promoCode.findMany({
      where: {
        isActive: true,
        validFrom: { lte: now },
        validUntil: { gte: now },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // ============================================================================
  // Gift Card Management
  // ============================================================================

  /**
   * Find gift card by code
   */
  async findGiftCardByCode(code: string) {
    return prisma.giftCard.findUnique({
      where: { code },
    });
  }

  /**
   * Validate gift card
   */
  async validateGiftCard(code: string): Promise<boolean> {
    const giftCard = await this.findGiftCardByCode(code);

    if (!giftCard) {
      return false;
    }

    const now = new Date();

    return giftCard.isActive && giftCard.expiresAt >= now && giftCard.balance > 0;
  }

  /**
   * Update gift card balance
   */
  async updateGiftCardBalance(code: string, amount: number) {
    return prisma.giftCard.update({
      where: { code },
      data: {
        balance: { decrement: amount },
      },
    });
  }

  /**
   * Create gift card
   */
  async createGiftCard(data: {
    code: string;
    initialAmount: number;
    recipientEmail: string;
    expiresAt: Date;
    purchasedBy?: string;
  }) {
    return prisma.giftCard.create({
      data: {
        code: data.code,
        initialAmount: data.initialAmount,
        balance: data.initialAmount,
        recipientEmail: data.recipientEmail,
        expiresAt: data.expiresAt,
        purchasedBy: data.purchasedBy,
      },
    });
  }
}

export const paymentRepository = new PaymentRepository();
