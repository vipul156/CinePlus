import type { Context } from "elysia";
import { verifyToken, extractTokenFromHeader, type JWTPayload } from "@common/utils/jwt.util";
import { cacheService, CacheKeys } from "@cache/cache.service";

/**
 * User role types for authorization
 * Implements requirement 2.1 for role-based access control
 */
export type UserRole = "CUSTOMER" | "THEATER_OWNER" | "ADMIN";

/**
 * Extended context with authenticated user information
 */
export interface AuthContext extends Context {
  user: JWTPayload;
}

/**
 * Authentication error class
 */
export class AuthenticationError extends Error {
  constructor(
    message: string,
    public statusCode: number = 401
  ) {
    super(message);
    this.name = "AuthenticationError";
  }
}

/**
 * Authorization error class
 */
export class AuthorizationError extends Error {
  constructor(
    message: string,
    public statusCode: number = 403
  ) {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * JWT Authentication Middleware
 *
 * Extracts and verifies JWT tokens from Authorization headers.
 * Validates user sessions against Redis when available.
 * Implements graceful degradation when Redis is unavailable.
 *
 * Requirements:
 * - 2.1: Support three user roles (Customer, Theater_Owner, Admin)
 * - 2.2: Verify user has required role for actions
 * - 2.4: Include role information in JWT claims
 *
 * @param context - Elysia context object
 * @throws AuthenticationError if token is missing, invalid, or expired
 * @throws AuthenticationError if session is invalid (when Redis is available)
 *
 * @example
 * ```typescript
 * app.get("/protected", authMiddleware, (context: AuthContext) => {
 *   return { userId: context.user.userId };
 * });
 * ```
 */
export const authMiddleware = async (context: Context): Promise<void> => {
  try {
    // Extract token from Authorization header
    const authHeader = context.request.headers.get("authorization");
    const token = extractTokenFromHeader(authHeader || undefined);

    if (!token) {
      throw new AuthenticationError("Authorization token is required");
    }

    // Verify JWT token
    let payload: JWTPayload;
    try {
      payload = verifyToken(token);
    } catch (error) {
      if (error instanceof Error) {
        throw new AuthenticationError(error.message);
      }
      throw new AuthenticationError("Token verification failed");
    }

    // Validate session in Redis (with graceful degradation)
    if (payload.sessionId) {
      try {
        const sessionKey = CacheKeys.session(payload.sessionId);
        const sessionExists = await cacheService.exists(sessionKey);

        if (!sessionExists) {
          // Session not found in Redis - could mean:
          // 1. User logged out
          // 2. Session expired
          // 3. Redis is unavailable

          // Check if Redis is available by trying to get session
          const sessionData = await cacheService.get(sessionKey);

          // If we get null but no error, Redis is working but session doesn't exist
          if (sessionData === null) {
            throw new AuthenticationError("Session has expired or is invalid");
          }
        }
      } catch (error) {
        // If error is AuthenticationError, rethrow it
        if (error instanceof AuthenticationError) {
          throw error;
        }

        // Otherwise, Redis might be unavailable - log warning and continue
        // This implements graceful degradation as per task requirements
        console.warn("⚠️  Redis unavailable for session validation, skipping session check");
      }
    }

    // Attach user information to context
    (context as AuthContext).user = payload;
  } catch (error) {
    if (error instanceof AuthenticationError) {
      throw error;
    }
    throw new AuthenticationError("Authentication failed");
  }
};

/**
 * Role-Based Authorization Guard
 *
 * Creates a middleware that checks if the authenticated user has one of the required roles.
 * Must be used after authMiddleware.
 *
 * Requirements:
 * - 2.2: Verify user has required role
 * - 2.3: Return 403 Forbidden when authorization fails
 *
 * @param allowedRoles - Array of roles that are allowed to access the route
 * @returns Middleware function that validates user role
 *
 * @example
 * ```typescript
 * // Only admins can access
 * app.get("/admin/users", authMiddleware, requireRole(["ADMIN"]), handler);
 *
 * // Theater owners and admins can access
 * app.post("/theaters", authMiddleware, requireRole(["THEATER_OWNER", "ADMIN"]), handler);
 * ```
 */
export const requireRole = (allowedRoles: UserRole[]) => {
  return async (context: Context): Promise<void> => {
    const authContext = context as AuthContext;

    // Ensure user is authenticated
    if (!authContext.user) {
      throw new AuthenticationError("Authentication required");
    }

    // Check if user has one of the allowed roles
    if (!allowedRoles.includes(authContext.user.role)) {
      throw new AuthorizationError(`Access denied. Required roles: ${allowedRoles.join(", ")}`);
    }
  };
};

/**
 * Customer Role Guard
 * Shorthand for requireRole(["CUSTOMER"])
 */
export const requireCustomer = () => requireRole(["CUSTOMER"]);

/**
 * Theater Owner Role Guard
 * Shorthand for requireRole(["THEATER_OWNER"])
 */
export const requireTheaterOwner = () => requireRole(["THEATER_OWNER"]);

/**
 * Admin Role Guard
 * Shorthand for requireRole(["ADMIN"])
 */
export const requireAdmin = () => requireRole(["ADMIN"]);

/**
 * Theater Owner or Admin Role Guard
 * Shorthand for requireRole(["THEATER_OWNER", "ADMIN"])
 */
export const requireTheaterOwnerOrAdmin = () => requireRole(["THEATER_OWNER", "ADMIN"]);

/**
 * Optional Authentication Middleware
 *
 * Similar to authMiddleware but doesn't throw an error if no token is provided.
 * Useful for routes that have different behavior for authenticated vs unauthenticated users.
 *
 * @param context - Elysia context object
 *
 * @example
 * ```typescript
 * app.get("/movies", optionalAuth, (context: Context) => {
 *   const authContext = context as AuthContext;
 *   if (authContext.user) {
 *     // Return personalized results
 *   } else {
 *     // Return generic results
 *   }
 * });
 * ```
 */
export const optionalAuth = async (context: Context): Promise<void> => {
  try {
    const authHeader = context.request.headers.get("authorization");
    const token = extractTokenFromHeader(authHeader || undefined);

    if (!token) {
      // No token provided, continue without authentication
      return;
    }

    // Verify JWT token
    const payload = verifyToken(token);

    // Validate session in Redis (with graceful degradation)
    if (payload.sessionId) {
      try {
        const sessionKey = CacheKeys.session(payload.sessionId);
        const sessionExists = await cacheService.exists(sessionKey);

        if (!sessionExists) {
          // Session invalid, don't attach user to context
          return;
        }
      } catch (error) {
        // Redis unavailable, skip session check
        console.warn("⚠️  Redis unavailable for session validation in optionalAuth");
      }
    }

    // Attach user information to context
    (context as AuthContext).user = payload;
  } catch (error) {
    // Silently fail for optional auth
    // Don't attach user to context if token is invalid
  }
};

/**
 * Session Validation Helper
 *
 * Validates if a session exists and is active in Redis.
 * Used by authentication services for session management.
 *
 * @param sessionId - Session ID to validate
 * @returns True if session is valid, false otherwise
 *
 * @example
 * ```typescript
 * const isValid = await validateSession("session-123");
 * if (!isValid) {
 *   throw new Error("Session expired");
 * }
 * ```
 */
export const validateSession = async (sessionId: string): Promise<boolean> => {
  try {
    const sessionKey = CacheKeys.session(sessionId);
    return await cacheService.exists(sessionKey);
  } catch (error) {
    // If Redis is unavailable, we can't validate the session
    // Return true to allow graceful degradation (JWT is still valid)
    console.warn("⚠️  Redis unavailable for session validation, allowing request");
    return true;
  }
};

/**
 * Invalidate Session Helper
 *
 * Removes a session from Redis, effectively logging out the user.
 * Used by authentication services for logout functionality.
 *
 * @param sessionId - Session ID to invalidate
 *
 * @example
 * ```typescript
 * await invalidateSession("session-123");
 * ```
 */
export const invalidateSession = async (sessionId: string): Promise<void> => {
  try {
    const sessionKey = CacheKeys.session(sessionId);
    await cacheService.delete(sessionKey);
  } catch (error) {
    console.error("❌ Failed to invalidate session:", error);
    // Don't throw error - session might already be expired or Redis unavailable
  }
};

/**
 * Invalidate All User Sessions Helper
 *
 * Removes all sessions for a specific user from Redis.
 * Used for security operations like password reset or account suspension.
 *
 * @param userId - User ID whose sessions should be invalidated
 *
 * @example
 * ```typescript
 * await invalidateAllUserSessions("user-123");
 * ```
 */
export const invalidateAllUserSessions = async (userId: string): Promise<void> => {
  try {
    const userSessionsKey = CacheKeys.userSessions(userId);

    // Get all session IDs for this user
    const sessionIds = await cacheService.get<string[]>(userSessionsKey);

    if (sessionIds && sessionIds.length > 0) {
      // Delete each session
      for (const sessionId of sessionIds) {
        await invalidateSession(sessionId);
      }

      // Delete the user sessions list
      await cacheService.delete(userSessionsKey);
    }
  } catch (error) {
    console.error("❌ Failed to invalidate all user sessions:", error);
    // Don't throw error - Redis might be unavailable
  }
};

/**
 * Store Session Helper
 *
 * Stores a session in Redis with the configured TTL.
 * Used by authentication services during login.
 *
 * @param sessionId - Session ID to store
 * @param sessionData - Session data to store
 * @param ttl - Time to live in seconds (defaults to 7 days)
 *
 * @example
 * ```typescript
 * await storeSession("session-123", {
 *   userId: "user-123",
 *   createdAt: new Date(),
 *   ipAddress: "192.168.1.1"
 * });
 * ```
 */
export const storeSession = async (
  sessionId: string,
  sessionData: Record<string, any>,
  ttl: number = 604800 // 7 days
): Promise<void> => {
  try {
    const sessionKey = CacheKeys.session(sessionId);
    await cacheService.set(sessionKey, sessionData, ttl);

    // Also track this session in the user's active sessions list
    if (sessionData.userId) {
      const userSessionsKey = CacheKeys.userSessions(sessionData.userId);
      const existingSessions = (await cacheService.get<string[]>(userSessionsKey)) || [];

      if (!existingSessions.includes(sessionId)) {
        existingSessions.push(sessionId);
        await cacheService.set(userSessionsKey, existingSessions, ttl);
      }
    }
  } catch (error) {
    console.error("❌ Failed to store session:", error);
    // Don't throw error - Redis might be unavailable
    // JWT will still work without session storage
  }
};
