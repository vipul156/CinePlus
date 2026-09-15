import { Prisma, Theater, Screen } from "@prisma/client";
import { prisma } from "../prisma.service";

export interface CreateTheaterData {
  name: string;
  ownerId: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  amenities: any;
}

export interface UpdateTheaterData {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  amenities?: any;
}

export interface TheaterFilters {
  ownerId?: string;
  city?: string;
  state?: string;
  country?: string;
}

export interface CreateScreenData {
  theaterId: string;
  screenNumber: number;
  screenType: string;
  capacity: number;
  seats: any[];
}

export interface UpdateScreenData {
  screenNumber?: number;
  screenType?: string;
  capacity?: number;
  seats?: any[];
}

export class TheaterRepository {
  /**
   * Create a new theater
   */
  async create(data: CreateTheaterData): Promise<Theater> {
    return prisma.theater.create({
      data: {
        name: data.name,
        ownerId: data.ownerId,
        address: data.address,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        country: data.country,
        latitude: data.latitude,
        longitude: data.longitude,
        timezone: data.timezone,
        amenities: data.amenities,
      },
    });
  }

  /**
   * Find theater by ID (excluding soft-deleted)
   */
  async findById(id: string): Promise<Theater | null> {
    return prisma.theater.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  /**
   * Update theater
   */
  async update(id: string, data: UpdateTheaterData): Promise<Theater> {
    return prisma.theater.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft delete theater
   */
  async softDelete(id: string): Promise<Theater> {
    return prisma.theater.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Find theaters with filters and pagination
   */
  async findMany(
    filters: TheaterFilters,
    page: number = 1,
    limit: number = 20
  ): Promise<{ theaters: Theater[]; total: number }> {
    const where: Prisma.TheaterWhereInput = {
      deletedAt: null,
    };

    if (filters.ownerId) {
      where.ownerId = filters.ownerId;
    }

    if (filters.city) {
      where.city = { contains: filters.city, mode: "insensitive" };
    }

    if (filters.state) {
      where.state = { contains: filters.state, mode: "insensitive" };
    }

    if (filters.country) {
      where.country = { contains: filters.country, mode: "insensitive" };
    }

    const [theaters, total] = await Promise.all([
      prisma.theater.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          screens: true,
        },
      }),
      prisma.theater.count({ where }),
    ]);

    return { theaters, total };
  }

  /**
   * Find nearby theaters using Haversine formula
   * @param latitude - Center point latitude
   * @param longitude - Center point longitude
   * @param radiusKm - Search radius in kilometers
   */
  async findNearby(
    latitude: number,
    longitude: number,
    radiusKm: number = 10
  ): Promise<Array<Theater & { distance: number }>> {
    // Fetch all theaters (MongoDB doesn't have built-in geospatial queries in Prisma)
    const allTheaters = await prisma.theater.findMany({
      where: {
        deletedAt: null,
      },
      include: {
        screens: true,
      },
    });

    // Calculate distance using Haversine formula
    const theatersWithDistance = allTheaters
      .map((theater) => {
        const distance = this.calculateDistance(
          latitude,
          longitude,
          theater.latitude,
          theater.longitude
        );
        return {
          ...theater,
          distance,
        };
      })
      .filter((theater) => theater.distance <= radiusKm)
      .sort((a, b) => a.distance - b.distance);

    return theatersWithDistance;
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   * @returns Distance in kilometers
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return Math.round(distance * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Convert degrees to radians
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Find theaters by city
   */
  async findByCity(city: string): Promise<Theater[]> {
    return prisma.theater.findMany({
      where: {
        city: { contains: city, mode: "insensitive" },
        deletedAt: null,
      },
      include: {
        screens: true,
      },
      orderBy: { name: "asc" },
    });
  }

  /**
   * Get theater with screens
   */
  async findByIdWithScreens(id: string): Promise<Theater | null> {
    return prisma.theater.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        screens: {
          orderBy: { screenNumber: "asc" },
        },
        owner: {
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
   * Get theaters by owner
   */
  async findByOwnerId(ownerId: string): Promise<Theater[]> {
    return prisma.theater.findMany({
      where: {
        ownerId,
        deletedAt: null,
      },
      include: {
        screens: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // ============================================================================
  // Screen Management
  // ============================================================================

  /**
   * Create a new screen
   */
  async createScreen(data: CreateScreenData): Promise<Screen> {
    return prisma.screen.create({
      data: {
        theaterId: data.theaterId,
        screenNumber: data.screenNumber,
        screenType: data.screenType,
        capacity: data.capacity,
        seats: data.seats,
      },
    });
  }

  /**
   * Find screen by ID
   */
  async findScreenById(id: string): Promise<Screen | null> {
    return prisma.screen.findUnique({
      where: { id },
      include: {
        theater: true,
      },
    });
  }

  /**
   * Update screen
   */
  async updateScreen(id: string, data: UpdateScreenData): Promise<Screen> {
    return prisma.screen.update({
      where: { id },
      data,
    });
  }

  /**
   * Delete screen
   */
  async deleteScreen(id: string): Promise<Screen> {
    return prisma.screen.delete({
      where: { id },
    });
  }

  /**
   * Find screens by theater ID
   */
  async findScreensByTheaterId(theaterId: string): Promise<Screen[]> {
    return prisma.screen.findMany({
      where: { theaterId },
      orderBy: { screenNumber: "asc" },
    });
  }

  /**
   * Check if screen number exists in theater
   */
  async screenNumberExists(theaterId: string, screenNumber: number): Promise<boolean> {
    const count = await prisma.screen.count({
      where: {
        theaterId,
        screenNumber,
      },
    });
    return count > 0;
  }

  /**
   * Get screen with showtimes
   */
  async findScreenByIdWithShowtimes(
    id: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<Screen | null> {
    const showtimeWhere: Prisma.ShowtimeWhereInput = {
      status: "ACTIVE",
    };

    if (startDate || endDate) {
      showtimeWhere.startTime = {};
      if (startDate) {
        showtimeWhere.startTime.gte = startDate;
      }
      if (endDate) {
        showtimeWhere.startTime.lte = endDate;
      }
    }

    return prisma.screen.findUnique({
      where: { id },
      include: {
        theater: true,
        showtimes: {
          where: showtimeWhere,
          include: {
            movie: true,
          },
          orderBy: {
            startTime: "asc",
          },
        },
      },
    });
  }

  /**
   * Get theater statistics
   */
  async getTheaterStats(theaterId: string, startDate: Date, endDate: Date) {
    const screens = await prisma.screen.findMany({
      where: { theaterId },
      include: {
        showtimes: {
          where: {
            startTime: {
              gte: startDate,
              lte: endDate,
            },
          },
          include: {
            bookings: {
              where: {
                status: "CONFIRMED",
              },
            },
          },
        },
      },
    });

    let totalCapacity = 0;
    let totalBookedSeats = 0;
    let totalShowtimes = 0;
    let totalRevenue = 0;

    screens.forEach((screen) => {
      screen.showtimes.forEach((showtime) => {
        totalShowtimes++;
        totalCapacity += showtime.totalSeats;
        totalBookedSeats += showtime.totalSeats - showtime.availableSeats;

        showtime.bookings.forEach((booking) => {
          totalRevenue += booking.totalAmount;
        });
      });
    });

    const occupancyRate = totalCapacity > 0 ? (totalBookedSeats / totalCapacity) * 100 : 0;

    return {
      totalScreens: screens.length,
      totalShowtimes,
      totalCapacity,
      totalBookedSeats,
      occupancyRate: Math.round(occupancyRate * 100) / 100,
      totalRevenue,
      averageRevenuePerShowtime: totalShowtimes > 0 ? totalRevenue / totalShowtimes : 0,
    };
  }

  /**
   * Get all cities with theaters
   */
  async getAllCities(): Promise<string[]> {
    const theaters = await prisma.theater.findMany({
      where: {
        deletedAt: null,
      },
      select: {
        city: true,
      },
      distinct: ["city"],
    });

    return theaters.map((t) => t.city).sort();
  }

  /**
   * Get all states with theaters
   */
  async getAllStates(): Promise<string[]> {
    const theaters = await prisma.theater.findMany({
      where: {
        deletedAt: null,
      },
      select: {
        state: true,
      },
      distinct: ["state"],
    });

    return theaters.map((t) => t.state).sort();
  }

  /**
   * Validate coordinates
   */
  validateCoordinates(latitude: number, longitude: number): boolean {
    return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
  }
}

export const theaterRepository = new TheaterRepository();
