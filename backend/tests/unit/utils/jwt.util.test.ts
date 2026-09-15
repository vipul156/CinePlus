import { describe, expect, test, beforeAll } from "bun:test";
import {
  generateAccessToken,
  generateRefreshToken,
  generateTokenPair,
  verifyToken,
  decodeToken,
  extractTokenFromHeader,
  isTokenExpired,
  type JWTPayload,
} from "@common/utils/jwt.util";

describe("JWT Utilities", () => {
  const mockPayload: JWTPayload = {
    userId: "user123",
    email: "test@example.com",
    role: "CUSTOMER",
    sessionId: "session123",
  };

  describe("generateAccessToken", () => {
    test("should generate a valid access token", () => {
      const token = generateAccessToken(mockPayload);

      expect(token).toBeDefined();
      expect(typeof token).toBe("string");
      expect(token.split(".").length).toBe(3); // JWT has 3 parts
    });

    test("should include payload data in token", () => {
      const token = generateAccessToken(mockPayload);
      const decoded = decodeToken(token);

      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(mockPayload.userId);
      expect(decoded?.email).toBe(mockPayload.email);
      expect(decoded?.role).toBe(mockPayload.role);
    });
  });

  describe("generateRefreshToken", () => {
    test("should generate a valid refresh token", () => {
      const token = generateRefreshToken(mockPayload);

      expect(token).toBeDefined();
      expect(typeof token).toBe("string");
      expect(token.split(".").length).toBe(3);
    });

    test("should include session ID in refresh token", () => {
      const token = generateRefreshToken(mockPayload);
      const decoded = decodeToken(token);

      expect(decoded?.sessionId).toBe(mockPayload.sessionId);
    });
  });

  describe("generateTokenPair", () => {
    test("should generate both access and refresh tokens", () => {
      const tokens = generateTokenPair(mockPayload);

      expect(tokens.accessToken).toBeDefined();
      expect(tokens.refreshToken).toBeDefined();
      expect(tokens.expiresIn).toBe(900); // 15 minutes in seconds
    });

    test("should generate different tokens for access and refresh", () => {
      const tokens = generateTokenPair(mockPayload);

      expect(tokens.accessToken).not.toBe(tokens.refreshToken);
    });
  });

  describe("verifyToken", () => {
    test("should verify and decode a valid token", () => {
      const token = generateAccessToken(mockPayload);
      const decoded = verifyToken(token);

      expect(decoded.userId).toBe(mockPayload.userId);
      expect(decoded.email).toBe(mockPayload.email);
      expect(decoded.role).toBe(mockPayload.role);
    });

    test("should throw error for invalid token", () => {
      expect(() => verifyToken("invalid.token.here")).toThrow();
    });

    test("should throw error for malformed token", () => {
      expect(() => verifyToken("not-a-jwt")).toThrow();
    });
  });

  describe("decodeToken", () => {
    test("should decode token without verification", () => {
      const token = generateAccessToken(mockPayload);
      const decoded = decodeToken(token);

      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(mockPayload.userId);
    });

    test("should return null for invalid token", () => {
      const decoded = decodeToken("invalid-token");

      expect(decoded).toBeNull();
    });
  });

  describe("extractTokenFromHeader", () => {
    test("should extract token from valid Bearer header", () => {
      const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9";
      const header = `Bearer ${token}`;

      const extracted = extractTokenFromHeader(header);

      expect(extracted).toBe(token);
    });

    test("should return null for missing header", () => {
      const extracted = extractTokenFromHeader(undefined);

      expect(extracted).toBeNull();
    });

    test("should return null for invalid format", () => {
      const extracted = extractTokenFromHeader("InvalidFormat token");

      expect(extracted).toBeNull();
    });

    test("should return null for missing Bearer prefix", () => {
      const extracted = extractTokenFromHeader("token123");

      expect(extracted).toBeNull();
    });
  });

  describe("isTokenExpired", () => {
    test("should return false for valid non-expired token", () => {
      const token = generateAccessToken(mockPayload);

      expect(isTokenExpired(token)).toBe(false);
    });

    test("should return true for invalid token", () => {
      expect(isTokenExpired("invalid-token")).toBe(true);
    });

    test("should return true for malformed token", () => {
      expect(isTokenExpired("not.a.jwt")).toBe(true);
    });
  });

  describe("Token consistency", () => {
    test("should generate different tokens for different users", () => {
      const payload1: JWTPayload = {
        userId: "user1",
        email: "user1@example.com",
        role: "CUSTOMER",
      };

      const payload2: JWTPayload = {
        userId: "user2",
        email: "user2@example.com",
        role: "ADMIN",
      };

      const token1 = generateAccessToken(payload1);
      const token2 = generateAccessToken(payload2);

      expect(token1).not.toBe(token2);
    });

    test("should preserve all user roles", () => {
      const roles: Array<"CUSTOMER" | "THEATER_OWNER" | "ADMIN"> = [
        "CUSTOMER",
        "THEATER_OWNER",
        "ADMIN",
      ];

      roles.forEach((role) => {
        const payload: JWTPayload = {
          userId: "user123",
          email: "test@example.com",
          role,
        };

        const token = generateAccessToken(payload);
        const decoded = verifyToken(token);

        expect(decoded.role).toBe(role);
      });
    });
  });
});
