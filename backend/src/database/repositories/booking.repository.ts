import { Prisma, Booking, BookingStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "../prisma.service";

export interface CreateBookingData {
  userId: string;
  showtimeId: string;
  bookingReference: string;
  seats: any[];
  seatCount: number;
  subtotal: number;
  discount?: number;
  tax: number;
  totalAmount: number;
  promoCode?: string;
  promoDiscount?: number;
  pointsUsed?: number;
  pointsEarned?: number;
  qrCode: string;
  expiresAt: Date;
}

export interface UpdateBookingData {
  status?: BookingStatus;
  paymentId?: string;
  paymentMethod?: string;
  paymentStatus?: PaymentStatus;
  cancelledAt?: Date;
  cancellationReason?: string;
  refundAmount?: number;
  refundStatus?: any;
  isVerified?: boolean;
  verifiedAt?: Date;
  confirmedAt?: Date;
}

export interface BookingFilters {
  userId?: string;
  showtimeId?: string;
  status?: BookingStatus;
  paymentStatus?: PaymentStatus;
  startDate?: Date;
  endDate?: Date;
}

export class BookingRepository {
  /**
   * Create a new booking
   */
  async create(data: CreateBookingData): Promise<Booking> {
    return prisma.booking.create({
      data: {
        userId: data.userId,
        showtimeId: data.showtimeId,
        bookingReference: data.bookingReference,
        seats: data.seats,
        seatCount: data.seatCount,
        subtotal: data.subtotal,
        discount: data.discount || 0,
        tax: data.tax,
        totalAmount: data.totalAmount,
        promoCode: data.promoCode,
        promoDiscount: data.promoDiscount || 0,
        pointsUsed: data.pointsUsed || 0,
        pointsEarned: data.pointsEarned || 0,
        qrCode: data.qrCode,
        expiresAt: data.expiresAt,
      },
    });
  }

  /**
   * Find booking by ID
   */
  async findById(id: string): Promise<Booking | null> {
    return prisma.booking.findUnique({
      where: { id },
    });
  }

  /**
   * Find booking by reference
   */
  async findByReference(reference: string): Promise<Booking | null> {
    return prisma.booking.findUnique({
      where: { bookingReference: reference },
    });
  }

  /**
   * Find booking by QR code
   */
  async findByQRCode(qrCode: string): Promise<Booking | null> {
    return prisma.booking.findUnique({
      where: { qrCode },
    });
  }

  /**
   * Update booking
   */
  async update(id: string, data: UpdateBookingData): Promise<Booking> {
    return prisma.booking.update({
      where: { id },
      data,
    });
  }

  /**
   * Find bookings with filters and pagination
   */
  async findMany(
    filters: BookingFilters,
    page: number = 1,
    limit: number = 20
  ): Promise<{ bookings: Booking[]; total: number }> {
    const where: Prisma.BookingWhereInput = {};

    if (filters.userId) {
      where.userId = filters.userId;
    }

    if (filters.showtimeId) {
      where.showtimeId = filters.showtimeId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.paymentStatus) {
      where.paymentStatus = filters.paymentStatus;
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

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          showtime: {
            include: {
              movie: true,
              screen: {
                include: {
                  theater: true,
                },
              },
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phoneNumber: true,
            },
          },
        },
      }),
      prisma.booking.count({ where }),
    ]);

    return { bookings, total };
  }

  /**
   * Find expired bookings
   */
  async findExpiredBookings(limit: number = 100): Promise<Booking[]> {
    return prisma.booking.findMany({
      where: {
        status: BookingStatus.PENDING,
        expiresAt: {
          lte: new Date(),
        },
      },
      take: limit,
    });
  }

  /**
   * Get booking statistics for date range
   */
  async getBookingStats(startDate: Date, endDate: Date) {
    const bookings = await prisma.booking.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: BookingStatus.CONFIRMED,
      },
      select: {
        totalAmount: true,
        seatCount: true,
        paymentMethod: true,
        createdAt: true,
      },
    });

    const totalBookings = bookings.length;
    const totalRevenue = bookings.reduce((sum, booking) => sum + booking.totalAmount, 0);
    const totalSeats = bookings.reduce((sum, booking) => sum + booking.seatCount, 0);

    // Group by payment method
    const revenueByPaymentMethod = bookings.reduce(
      (acc, booking) => {
        const method = booking.paymentMethod || "unknown";
        acc[method] = (acc[method] || 0) + booking.totalAmount;
        return acc;
      },
      {} as Record<string, number>
    );

    return {
      totalBookings,
      totalRevenue,
      totalSeats,
      averageBookingValue: totalBookings > 0 ? totalRevenue / totalBookings : 0,
      revenueByPaymentMethod,
    };
  }

  /**
   * Get user booking history
   */
  async getUserBookingHistory(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ bookings: Booking[]; total: number }> {
    return this.findMany({ userId }, page, limit);
  }

  /**
   * Get bookings for a showtime
   */
  async getShowtimeBookings(showtimeId: string, status?: BookingStatus): Promise<Booking[]> {
    const where: Prisma.BookingWhereInput = {
      showtimeId,
    };

    if (status) {
      where.status = status;
    }

    return prisma.booking.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  /**
   * Count bookings by status
   */
  async countByStatus(status: BookingStatus): Promise<number> {
    return prisma.booking.count({
      where: { status },
    });
  }

  /**
   * Get top movies by booking count
   */
  async getTopMoviesByBookings(startDate: Date, endDate: Date, limit: number = 10) {
    const bookings = await prisma.booking.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: BookingStatus.CONFIRMED,
      },
      include: {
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
    });

    // Group by movie
    const movieStats = bookings.reduce(
      (acc, booking) => {
        const movieId = booking.showtime.movie.id;
        const movieTitle = booking.showtime.movie.title;

        if (!acc[movieId]) {
          acc[movieId] = {
            movieId,
            movieTitle,
            bookingCount: 0,
            totalRevenue: 0,
            totalSeats: 0,
          };
        }

        acc[movieId].bookingCount += 1;
        acc[movieId].totalRevenue += booking.totalAmount;
        acc[movieId].totalSeats += booking.seatCount;

        return acc;
      },
      {} as Record<string, any>
    );

    return Object.values(movieStats)
      .sort((a, b) => b.bookingCount - a.bookingCount)
      .slice(0, limit);
  }

  /**
   * Bulk update booking status
   */
  async bulkUpdateStatus(
    bookingIds: string[],
    status: BookingStatus,
    additionalData?: Partial<UpdateBookingData>
  ): Promise<number> {
    const result = await prisma.booking.updateMany({
      where: {
        id: { in: bookingIds },
      },
      data: {
        status,
        ...additionalData,
      },
    });

    return result.count;
  }

  /**
   * Get booking with full relations
   */
  async findByIdWithRelations(id: string): Promise<Booking | null> {
    return prisma.booking.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true,
          },
        },
        showtime: {
          include: {
            movie: true,
            screen: {
              include: {
                theater: true,
              },
            },
          },
        },
        payment: true,
        transactions: true,
        invoice: true,
      },
    });
  }

  /**
   * Check if user has booked a specific movie
   */
  async hasUserBookedMovie(userId: string, movieId: string): Promise<boolean> {
    const count = await prisma.booking.count({
      where: {
        userId,
        status: BookingStatus.CONFIRMED,
        showtime: {
          movieId,
        },
      },
    });

    return count > 0;
  }

  /**
   * Get user's booking preferences (genres from past bookings)
   */
  async getUserBookingPreferences(userId: string, limit: number = 10) {
    const bookings = await prisma.booking.findMany({
      where: {
        userId,
        status: BookingStatus.CONFIRMED,
      },
      include: {
        showtime: {
          include: {
            movie: {
              select: {
                genres: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
    });

    // Extract and count genres
    const genreCount = new Map<string, number>();
    bookings.forEach((booking) => {
      booking.showtime.movie.genres.forEach((genre) => {
        genreCount.set(genre, (genreCount.get(genre) || 0) + 1);
      });
    });

    // Sort by frequency
    return Array.from(genreCount.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([genre, count]) => ({ genre, count }));
  }
}

export const bookingRepository = new BookingRepository();
