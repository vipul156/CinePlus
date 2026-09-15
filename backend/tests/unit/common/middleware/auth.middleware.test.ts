import { describe, it, expect, beforeEach, mock } from "bun:test";
import {
  authMiddleware,
  requireRole,
  requireAdmin,
  requireTheaterOwner,
  requireCustomer,
  requireTheaterOwnerOrAdmin,
  optionalAuth,
  validateSession,
  invalidateSession,
  storeSession,
  AuthenticationError,
  AuthorizationError,
  type AuthContext,
} from "@common/middleware/auth.middleware";
import { generateAccessToken, type JWTPayload } from "@common/utils/jwt.util";
import { cacheService, CacheKeys } from "@cache/cache.service";
import type { Context } from "elysia";

// Mock cache service
const mockCacheService = {
  exists: mock(async () => true),
  get: mock(async () => null),
  set: mock(async () => {}),
  delete: mock(async () => {}),
};

// Replace cache service methods with mocks
Object.assign(cacheService, mockCacheService);

describe("Authentication Middleware", () => {
  let mockContext: Partial<Context>;
  let validToken: string;
  let validPayload: JWTPayload;

  beforeEach(() => {
    // Reset mocks
    mockCacheService.exists.mockClear();
    mockCacheService.get.mockClear();
    mockCacheService.set.mockClear();
    mockCacheService.delete.mockClear();

    // Setup valid payload and token
    validPayload = {
      userId: "user-123",
      email: "test@example.com",
      role: "CUSTOMER",
      sessionId: "session-123",
    };
    validToken = generateAccessToken(validPayload);

    // Setup mock context
    mockContext = {
      request: {
        headers: new Headers({
          authorization: `Bearer ${validToken}`,
        }),
      } as Request,
    };

    // Default mock behavior: session exists
    mockCacheService.exists.mockResolvedValue(true);
  });

  describe("authMiddleware", () => {
    it("should authenticate user with valid token and session", async () => {
      await authMiddleware(mockContext as Context);

      const authContext = mockContext as AuthContext;
      expect(authContext.user).toBeDefined();
      expect(authContext.user.userId).toBe("user-123");
      expect(authContext.user.email).toBe("test@example.com");
      expect(authContext.user.role).toBe("CUSTOMER");
    });

    it("should throw AuthenticationError when no token is provided", async () => {
      mockContext.request = {
        headers: new Headers(),
      } as Request;

      await expect(authMiddleware(mockContext as Context)).rejects.toThrow(AuthenticationError);
      await expect(authMiddleware(mockContext as Context)).rejects.toThrow(
        "Authorization token is required"
      );
    });

    it("should throw AuthenticationError when token format is invalid", async () => {
      mockContext.request = {
        headers: new Headers({
          authorization: "InvalidFormat token123",
        }),
      } as Request;

      await expect(authMiddleware(mockContext as Context)).rejects.toThrow(AuthenticationError);
    });

    it("should throw AuthenticationError when token is invalid", async () => {
      mockContext.request = {
        headers: new Headers({
          authorization: "Bearer invalid.token.here",
        }),
      } as Request;

      await expect(authMiddleware(mockContext as Context)).rejects.toThrow(AuthenticationError);
    });

    it("should throw AuthenticationError when session does not exist", async () => {
      mockCacheService.exists.mockResolvedValue(false);
      mockCacheService.get.mockResolvedValue(null);

      await expect(authMiddleware(mockContext as Context)).rejects.toThrow(AuthenticationError);
      await expect(authMiddleware(mockContext as Context)).rejects.toThrow(
        "Session has expired or is invalid"
      );
    });

    it("should gracefully degrade when Redis is unavailable", async () => {
      mockCacheService.exists.mockRejectedValue(new Error("Redis connection failed"));

      // Should not throw error, should continue with JWT validation only
      await authMiddleware(mockContext as Context);

      const authContext = mockContext as AuthContext;
      expect(authContext.user).toBeDefined();
      expect(authContext.user.userId).toBe("user-123");
    });

    it("should work without sessionId in token", async () => {
      const payloadWithoutSession: JWTPayload = {
        userId: "user-123",
        email: "test@example.com",
        role: "CUSTOMER",
      };
      const tokenWithoutSession = generateAccessToken(payloadWithoutSession);

      mockContext.request = {
        headers: new Headers({
          authorization: `Bearer ${tokenWithoutSession}`,
        }),
      } as Request;

      await authMiddleware(mockContext as Context);

      const authContext = mockContext as AuthContext;
      expect(authContext.user).toBeDefined();
      expect(authContext.user.userId).toBe("user-123");
    });
  });

  describe("requireRole", () => {
    beforeEach(async () => {
      // Authenticate user first
      await authMiddleware(mockContext as Context);
    });

    it("should allow access when user has required role", async () => {
      const middleware = requireRole(["CUSTOMER"]);
      await expect(middleware(mockContext as Context)).resolves.toBeUndefined();
    });

    it("should allow access when user has one of multiple required roles", async () => {
      const middleware = requireRole(["CUSTOMER", "ADMIN"]);
      await expect(middleware(mockContext as Context)).resolves.toBeUndefined();
    });

    it("should throw AuthorizationError when user does not have required role", async () => {
      const middleware = requireRole(["ADMIN"]);
      await expect(middleware(mockContext as Context)).rejects.toThrow(AuthorizationError);
    });

    it("should throw AuthenticationError when user is not authenticated", async () => {
      const unauthContext = { request: mockContext.request } as Context;
      const middleware = requireRole(["CUSTOMER"]);

      await expect(middleware(unauthContext)).rejects.toThrow(AuthenticationError);
    });
  });

  describe("Role-specific guards", () => {
    it("requireCustomer should allow CUSTOMER role", async () => {
      validPayload.role = "CUSTOMER";
      validToken = generateAccessToken(validPayload);
      mockContext.request = {
        headers: new Headers({ authorization: `Bearer ${validToken}` }),
      } as Request;

      await authMiddleware(mockContext as Context);
      await expect(requireCustomer()(mockContext as Context)).resolves.toBeUndefined();
    });

    it("requireTheaterOwner should allow THEATER_OWNER role", async () => {
      validPayload.role = "THEATER_OWNER";
      validToken = generateAccessToken(validPayload);
      mockContext.request = {
        headers: new Headers({ authorization: `Bearer ${validToken}` }),
      } as Request;

      await authMiddleware(mockContext as Context);
      await expect(requireTheaterOwner()(mockContext as Context)).resolves.toBeUndefined();
    });

    it("requireAdmin should allow ADMIN role", async () => {
      validPayload.role = "ADMIN";
      validToken = generateAccessToken(validPayload);
      mockContext.request = {
        headers: new Headers({ authorization: `Bearer ${validToken}` }),
      } as Request;

      await authMiddleware(mockContext as Context);
      await expect(requireAdmin()(mockContext as Context)).resolves.toBeUndefined();
    });

    it("requireTheaterOwnerOrAdmin should allow THEATER_OWNER", async () => {
      validPayload.role = "THEATER_OWNER";
      validToken = generateAccessToken(validPayload);
      mockContext.request = {
        headers: new Headers({ authorization: `Bearer ${validToken}` }),
      } as Request;

      await authMiddleware(mockContext as Context);
      await expect(requireTheaterOwnerOrAdmin()(mockContext as Context)).resolves.toBeUndefined();
    });

    it("requireTheaterOwnerOrAdmin should allow ADMIN", async () => {
      validPayload.role = "ADMIN";
      validToken = generateAccessToken(validPayload);
      mockContext.request = {
        headers: new Headers({ authorization: `Bearer ${validToken}` }),
      } as Request;

      await authMiddleware(mockContext as Context);
      await expect(requireTheaterOwnerOrAdmin()(mockContext as Context)).resolves.toBeUndefined();
    });
  });

  describe("optionalAuth", () => {
    it("should authenticate user when valid token is provided", async () => {
      await optionalAuth(mockContext as Context);

      const authContext = mockContext as AuthContext;
      expect(authContext.user).toBeDefined();
      expect(authContext.user.userId).toBe("user-123");
    });

    it("should not throw error when no token is provided", async () => {
      mockContext.request = {
        headers: new Headers(),
      } as Request;

      await expect(optionalAuth(mockContext as Context)).resolves.toBeUndefined();

      const authContext = mockContext as AuthContext;
      expect(authContext.user).toBeUndefined();
    });

    it("should not throw error when token is invalid", async () => {
      mockContext.request = {
        headers: new Headers({
          authorization: "Bearer invalid.token.here",
        }),
      } as Request;

      await expect(optionalAuth(mockContext as Context)).resolves.toBeUndefined();

      const authContext = mockContext as AuthContext;
      expect(authContext.user).toBeUndefined();
    });

    it("should not attach user when session is invalid", async () => {
      mockCacheService.exists.mockResolvedValue(false);

      await optionalAuth(mockContext as Context);

      const authContext = mockContext as AuthContext;
      expect(authContext.user).toBeUndefined();
    });

    it("should gracefully handle Redis errors", async () => {
      mockCacheService.exists.mockRejectedValue(new Error("Redis error"));

      await expect(optionalAuth(mockContext as Context)).resolves.toBeUndefined();

      const authContext = mockContext as AuthContext;
      expect(authContext.user).toBeDefined();
    });
  });

  describe("validateSession", () => {
    it("should return true when session exists", async () => {
      mockCacheService.exists.mockResolvedValue(true);

      const result = await validateSession("session-123");
      expect(result).toBe(true);
      expect(mockCacheService.exists).toHaveBeenCalledWith(CacheKeys.session("session-123"));
    });

    it("should return false when session does not exist", async () => {
      mockCacheService.exists.mockResolvedValue(false);

      const result = await validateSession("session-123");
      expect(result).toBe(false);
    });

    it("should return true when Redis is unavailable (graceful degradation)", async () => {
      mockCacheService.exists.mockRejectedValue(new Error("Redis error"));

      const result = await validateSession("session-123");
      expect(result).toBe(true);
    });
  });

  describe("invalidateSession", () => {
    it("should delete session from cache", async () => {
      await invalidateSession("session-123");

      expect(mockCacheService.delete).toHaveBeenCalledWith(CacheKeys.session("session-123"));
    });

    it("should not throw error when Redis fails", async () => {
      mockCacheService.delete.mockRejectedValue(new Error("Redis error"));

      await expect(invalidateSession("session-123")).resolves.toBeUndefined();
    });
  });

  describe("storeSession", () => {
    it("should store session in cache with default TTL", async () => {
      const sessionData = {
        userId: "user-123",
        createdAt: new Date(),
        ipAddress: "192.168.1.1",
      };

      await storeSession("session-123", sessionData);

      expect(mockCacheService.set).toHaveBeenCalledWith(
        CacheKeys.session("session-123"),
        sessionData,
        604800 // 7 days
      );
    });

    it("should store session with custom TTL", async () => {
      const sessionData = {
        userId: "user-123",
        createdAt: new Date(),
      };

      await storeSession("session-123", sessionData, 3600);

      expect(mockCacheService.set).toHaveBeenCalledWith(
        CacheKeys.session("session-123"),
        sessionData,
        3600
      );
    });

    it("should track session in user's active sessions list", async () => {
      mockCacheService.get.mockResolvedValue([]);

      const sessionData = {
        userId: "user-123",
        createdAt: new Date(),
      };

      await storeSession("session-123", sessionData);

      expect(mockCacheService.get).toHaveBeenCalledWith(CacheKeys.userSessions("user-123"));
      expect(mockCacheService.set).toHaveBeenCalledWith(
        CacheKeys.userSessions("user-123"),
        ["session-123"],
        604800
      );
    });

    it("should not duplicate session in user's active sessions list", async () => {
      mockCacheService.get.mockResolvedValue(["session-123"]);

      const sessionData = {
        userId: "user-123",
        createdAt: new Date(),
      };

      await storeSession("session-123", sessionData);

      // Should not call set for userSessions since session already exists
      const userSessionsCalls = mockCacheService.set.mock.calls.filter(
        (call) => call[0] === CacheKeys.userSessions("user-123")
      );
      expect(userSessionsCalls.length).toBe(0);
    });

    it("should not throw error when Redis fails", async () => {
      mockCacheService.set.mockRejectedValue(new Error("Redis error"));

      const sessionData = {
        userId: "user-123",
        createdAt: new Date(),
      };

      await expect(storeSession("session-123", sessionData)).resolves.toBeUndefined();
    });
  });

  describe("Error classes", () => {
    it("AuthenticationError should have correct properties", () => {
      const error = new AuthenticationError("Test error");
      expect(error.message).toBe("Test error");
      expect(error.statusCode).toBe(401);
      expect(error.name).toBe("AuthenticationError");
    });

    it("AuthenticationError should accept custom status code", () => {
      const error = new AuthenticationError("Test error", 403);
      expect(error.statusCode).toBe(403);
    });

    it("AuthorizationError should have correct properties", () => {
      const error = new AuthorizationError("Test error");
      expect(error.message).toBe("Test error");
      expect(error.statusCode).toBe(403);
      expect(error.name).toBe("AuthorizationError");
    });
  });
});
