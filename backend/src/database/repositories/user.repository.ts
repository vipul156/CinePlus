import { Prisma, User, UserRole } from "@prisma/client";
import { prisma } from "../prisma.service";

export interface CreateUserData {
  email: string;
  password?: string;
  name: string;
  phoneNumber?: string;
  role?: UserRole;
  notificationPrefs: {
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  socialProviders?: any;
}

export interface UpdateUserData {
  name?: string;
  phoneNumber?: string;
  profilePicture?: string;
  preferredLanguage?: string;
  timezone?: string;
  notificationPrefs?: any;
  loyaltyPoints?: number;
  isEmailVerified?: boolean;
  isActive?: boolean;
  isSuspended?: boolean;
  suspensionReason?: string;
  lastLoginAt?: Date;
  failedLoginAttempts?: number;
  accountLockedUntil?: Date;
  passwordHistory?: string[];
  lastPasswordChange?: Date;
}

export interface UserFilters {
  email?: string;
  role?: UserRole;
  isActive?: boolean;
  isSuspended?: boolean;
  searchTerm?: string;
}

export class UserRepository {
  /**
   * Create a new user
   */
  async create(data: CreateUserData): Promise<User> {
    return prisma.user.create({
      data: {
        email: data.email,
        password: data.password,
        name: data.name,
        phoneNumber: data.phoneNumber,
        role: data.role || UserRole.CUSTOMER,
        notificationPrefs: data.notificationPrefs,
        socialProviders: data.socialProviders,
        // Prisma does not write optional fields on create; an explicit null is
        // required so soft-delete filters (deletedAt: null) match the document.
        deletedAt: null,
      },
    });
  }

  /**
   * Find user by ID (excluding soft-deleted)
   */
  async findById(id: string): Promise<User | null> {
    return prisma.user.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  /**
   * Find user by email (excluding soft-deleted)
   */
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findFirst({
      where: {
        email,
        deletedAt: null,
      },
    });
  }

  /**
   * Update user by ID
   */
  async update(id: string, data: UpdateUserData): Promise<User> {
    return prisma.user.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft delete user
   */
  async softDelete(id: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });
  }

  /**
   * Find users with filters and pagination
   */
  async findMany(
    filters: UserFilters,
    page: number = 1,
    limit: number = 20
  ): Promise<{ users: User[]; total: number }> {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
    };

    if (filters.email) {
      where.email = { contains: filters.email, mode: "insensitive" };
    }

    if (filters.role) {
      where.role = filters.role;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.isSuspended !== undefined) {
      where.isSuspended = filters.isSuspended;
    }

    if (filters.searchTerm) {
      where.OR = [
        { email: { contains: filters.searchTerm, mode: "insensitive" } },
        { name: { contains: filters.searchTerm, mode: "insensitive" } },
        { phoneNumber: { contains: filters.searchTerm, mode: "insensitive" } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.count({ where }),
    ]);

    return { users, total };
  }

  /**
   * Increment failed login attempts
   */
  async incrementFailedLoginAttempts(id: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        failedLoginAttempts: { increment: 1 },
      },
    });
  }

  /**
   * Reset failed login attempts
   */
  async resetFailedLoginAttempts(id: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        failedLoginAttempts: 0,
        accountLockedUntil: null,
      },
    });
  }

  /**
   * Lock user account
   */
  async lockAccount(id: string, lockUntil: Date): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        accountLockedUntil: lockUntil,
      },
    });
  }

  /**
   * Update loyalty points
   */
  async updateLoyaltyPoints(
    id: string,
    points: number,
    operation: "add" | "subtract"
  ): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        loyaltyPoints: operation === "add" ? { increment: points } : { decrement: points },
      },
    });
  }

  /**
   * Get user with relations
   */
  async findByIdWithRelations(id: string, include?: Prisma.UserInclude): Promise<User | null> {
    return prisma.user.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include,
    });
  }

  /**
   * Count users by role
   */
  async countByRole(role: UserRole): Promise<number> {
    return prisma.user.count({
      where: {
        role,
        deletedAt: null,
      },
    });
  }

  /**
   * Get user registration trends
   */
  async getRegistrationTrends(
    startDate: Date,
    endDate: Date
  ): Promise<Array<{ date: string; count: number }>> {
    const users = await prisma.user.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        deletedAt: null,
      },
      select: {
        createdAt: true,
      },
    });

    // Group by date
    const trendsMap = new Map<string, number>();
    users.forEach((user) => {
      const dateKey = user.createdAt.toISOString().split("T")[0];
      trendsMap.set(dateKey, (trendsMap.get(dateKey) || 0) + 1);
    });

    return Array.from(trendsMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}

export const userRepository = new UserRepository();
