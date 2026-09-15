import { UserRole } from "@prisma/client";
import type { User } from "@prisma/client";
import { prisma } from "@database/prisma.service";
import { userRepository } from "@database/repositories/user.repository";
import { cacheService, CacheKeys, CacheTTL } from "@cache/cache.service";
import { hashPassword, comparePassword, generateRandomToken, hashSHA256 } from "@common/utils/crypto.util";
import { generateTokenPair, verifyToken, type JWTPayload, type TokenPair } from "@common/utils/jwt.util";
import { storeSession, invalidateSession, invalidateAllUserSessions } from "@common/middleware/auth.middleware";
import type { RegisterInput, LoginInput } from "./auth.schema";

/**
 * Public user shape returned by the API (never leaks password/hash fields)
 */
export interface PublicUser {
  id: string;
  email: string;
  name: string;
  phoneNumber: string | null;
  role: UserRole;
  isEmailVerified: boolean;
  profilePicture: string | null;
  createdAt: Date;
}

export const toPublicUser = (user: User): PublicUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  phoneNumber: user.phoneNumber,
  role: user.role,
  isEmailVerified: user.isEmailVerified,
  profilePicture: user.profilePicture,
  createdAt: user.createdAt,
});

/**
 * Domain errors mapped to HTTP status codes by the route layer
 */
export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code: string = "AUTH_ERROR"
  ) {
    super(message);
    this.name = "AuthError";
  }
}

interface RequestMeta {
  ip: string;
  userAgent: string;
}

const getSessionTtl = (): number => {
  // JWT_REFRESH_EXPIRY is a string like "7d" or "15m"; convert to seconds
  const match = /^(\d+)([dhm])$/.exec(process.env.JWT_REFRESH_EXPIRY || "7d");
  if (!match) return 604800;
  const value = parseInt(match[1] as string, 10);
  const unit = match[2];
  if (unit === "d") return value * 86400;
  if (unit === "h") return value * 3600;
  return value * 60;
};

export class AuthService {
  /**
   * Register a new customer account
   */
  async register(input: RegisterInput, meta: RequestMeta): Promise<{ user: PublicUser; tokens: TokenPair }> {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw new AuthError("An account with this email already exists", 409, "EMAIL_TAKEN");
    }

    const hashedPassword = await hashPassword(input.password);

    // Sequential writes instead of $transaction so registration also works on
    // standalone MongoDB (transactions require a replica set).
    const user = await userRepository.create({
      email: input.email,
      password: hashedPassword,
      name: input.name,
      ...(input.phoneNumber ? { phoneNumber: input.phoneNumber } : {}),
      role: UserRole.CUSTOMER,
      notificationPrefs: { email: true, sms: false, push: false },
    });

    await prisma.auditLog
      .create({
        data: {
          userId: user.id,
          action: "AUTH_REGISTER",
          entityType: "User",
          entityId: user.id,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
        },
      })
      .catch(() => undefined); // auditing must never block registration

    const tokens = await this.issueTokens(user, meta);
    return { user: toPublicUser(user), tokens };
  }

  /**
   * Login with email + password, enforcing lockout after repeated failures
   */
  async login(input: LoginInput, meta: RequestMeta): Promise<{ user: PublicUser; tokens: TokenPair }> {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      throw new AuthError("Invalid email or password", 401, "INVALID_CREDENTIALS");
    }

    if (user.isSuspended) {
      throw new AuthError("This account has been suspended", 403, "ACCOUNT_SUSPENDED");
    }

    if (!user.isActive) {
      throw new AuthError("This account is deactivated", 403, "ACCOUNT_INACTIVE");
    }

    if (!user.password) {
      throw new AuthError("This account uses social login. Please sign in with a provider.", 400, "SOCIAL_ONLY");
    }

    if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
      const minutes = Math.ceil((user.accountLockedUntil.getTime() - Date.now()) / 60000);
      throw new AuthError(`Account locked. Try again in ${minutes} minute(s).`, 423, "ACCOUNT_LOCKED");
    }

    const passwordValid = await comparePassword(input.password, user.password);

    if (!passwordValid) {
      const attempts = user.failedLoginAttempts + 1;
      const threshold = parseInt(process.env.ACCOUNT_LOCKOUT_THRESHOLD || "3", 10);
      if (attempts >= threshold) {
        const lockMinutes = parseInt(process.env.ACCOUNT_LOCKOUT_DURATION_MINUTES || "30", 10);
        await userRepository.lockAccount(user.id, new Date(Date.now() + lockMinutes * 60000));
        await userRepository.update(user.id, { failedLoginAttempts: 0 });
      } else {
        await userRepository.incrementFailedLoginAttempts(user.id);
      }
      throw new AuthError("Invalid email or password", 401, "INVALID_CREDENTIALS");
    }

    await userRepository.resetFailedLoginAttempts(user.id);
    await userRepository.update(user.id, { lastLoginAt: new Date() });

    await prisma.auditLog
      .create({
        data: {
          userId: user.id,
          action: "AUTH_LOGIN",
          entityType: "User",
          entityId: user.id,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
        },
      })
      .catch(() => undefined); // auditing must never block login

    const tokens = await this.issueTokens(user, meta);
    return { user: toPublicUser(user), tokens };
  }

  /**
   * Rotate tokens: verify the refresh token, revoke the old session,
   * and issue a fresh pair (refresh token rotation).
   */
  async refresh(refreshToken: string, meta: RequestMeta): Promise<{ user: PublicUser; tokens: TokenPair }> {
    let payload: JWTPayload;
    try {
      payload = verifyToken(refreshToken);
    } catch {
      throw new AuthError("Invalid or expired refresh token", 401, "INVALID_REFRESH_TOKEN");
    }

    const tokenHash = hashSHA256(refreshToken);
    const session = await prisma.session.findUnique({ where: { refreshToken: tokenHash } });

    if (!session) {
      // Reuse of a rotated/revoked token: revoke everything for this user
      await prisma.session.deleteMany({ where: { userId: payload.userId } });
      throw new AuthError("Session revoked. Please log in again.", 401, "SESSION_REVOKED");
    }

    if (session.expiresAt < new Date()) {
      await prisma.session.delete({ where: { id: session.id } });
      throw new AuthError("Refresh token has expired", 401, "REFRESH_TOKEN_EXPIRED");
    }

    const user = await userRepository.findById(payload.userId);
    if (!user || !user.isActive || user.isSuspended) {
      await prisma.session.delete({ where: { id: session.id } });
      throw new AuthError("Account is no longer active", 401, "ACCOUNT_INACTIVE");
    }

    // Rotate: delete the old session, issue a new pair
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    const tokens = await this.issueTokens(user, meta);
    return { user: toPublicUser(user), tokens };
  }

  /**
   * Logout: revoke the DB session, Redis session, and optionally all sessions
   */
  async logout(refreshToken: string, userId?: string, logoutAll: boolean = false): Promise<void> {
    const tokenHash = hashSHA256(refreshToken);
    const session = await prisma.session.findUnique({ where: { refreshToken: tokenHash } });

    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
      await invalidateSession(session.id);
    }

    if (userId) {
      if (logoutAll) {
        await prisma.session.deleteMany({ where: { userId } });
        await invalidateAllUserSessions(userId);
      }
      await cacheService.delete(CacheKeys.userProfile(userId));
    }
  }

  /**
   * Get the current user profile from an access token payload
   */
  async getProfile(userId: string): Promise<PublicUser> {
    const cached = await cacheService.get<PublicUser>(CacheKeys.userProfile(userId));
    if (cached) return cached;

    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AuthError("User not found", 404, "USER_NOT_FOUND");
    }

    const publicUser = toPublicUser(user);
    await cacheService.set(CacheKeys.userProfile(userId), publicUser, CacheTTL.USER_PROFILE);
    return publicUser;
  }

  /**
   * Issue an access/refresh pair, persist the hashed refresh token as a
   * Session row, and mirror the session in Redis (graceful if Redis is down).
   */
  private async issueTokens(user: User, meta: RequestMeta): Promise<TokenPair> {
    const sessionId = generateRandomToken(32);
    const tokens = generateTokenPair({
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionId,
    });

    const ttl = getSessionTtl();
    const tokenHash = hashSHA256(tokens.refreshToken);

    await prisma.session.create({
      data: {
        userId: user.id,
        refreshToken: tokenHash,
        ipAddress: meta.ip,
        userAgent: meta.userAgent,
        expiresAt: new Date(Date.now() + ttl * 1000),
      },
    });

    await storeSession(
      sessionId,
      {
        userId: user.id,
        email: user.email,
        role: user.role,
        createdAt: new Date().toISOString(),
      },
      ttl
    );

    return tokens;
  }
}

export const authService = new AuthService();
