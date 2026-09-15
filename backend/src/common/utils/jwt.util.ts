import jwt from "jsonwebtoken";
import { jwtConfig } from "@config/jwt";

/**
 * Converts a duration string like "15m" or "7d" into seconds
 */
const parseExpiryToSeconds = (expiry: string): number => {
  const match = /^(\d+)([smhd])$/.exec(expiry);
  if (!match) return 900; // default: 15 minutes
  const value = parseInt(match[1] as string, 10);
  switch (match[2] as "s" | "m" | "h" | "d") {
    case "s":
      return value;
    case "m":
      return value * 60;
    case "h":
      return value * 3600;
    case "d":
      return value * 86400;
    default:
      return 900;
  }
};

/**
 * JWT Token Payload Interface
 */
export interface JWTPayload {
  userId: string;
  email: string;
  role: "CUSTOMER" | "THEATER_OWNER" | "ADMIN";
  sessionId?: string;
}

/**
 * Token Pair Interface
 */
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Generates an access token with 15-minute expiration
 *
 * @param payload - User information to encode in the token
 * @returns JWT access token string
 *
 * @example
 * ```typescript
 * const token = generateAccessToken({
 *   userId: "123",
 *   email: "user@example.com",
 *   role: "CUSTOMER"
 * });
 * ```
 */
export const generateAccessToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, jwtConfig.secret, {
    expiresIn: parseExpiryToSeconds(jwtConfig.accessTokenExpiry),
    issuer: jwtConfig.issuer,
    audience: jwtConfig.audience,
  });
};

/**
 * Generates a refresh token with 7-day expiration
 *
 * @param payload - User information to encode in the token
 * @returns JWT refresh token string
 *
 * @example
 * ```typescript
 * const refreshToken = generateRefreshToken({
 *   userId: "123",
 *   email: "user@example.com",
 *   role: "CUSTOMER",
 *   sessionId: "session-123"
 * });
 * ```
 */
export const generateRefreshToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, jwtConfig.secret, {
    expiresIn: parseExpiryToSeconds(jwtConfig.refreshTokenExpiry),
    issuer: jwtConfig.issuer,
    audience: jwtConfig.audience,
  });
};

/**
 * Generates both access and refresh tokens
 *
 * @param payload - User information to encode in the tokens
 * @returns Object containing both tokens and expiration time
 *
 * @example
 * ```typescript
 * const tokens = generateTokenPair({
 *   userId: "123",
 *   email: "user@example.com",
 *   role: "CUSTOMER",
 *   sessionId: "session-123"
 * });
 * console.log(tokens.accessToken, tokens.refreshToken, tokens.expiresIn);
 * ```
 */
export const generateTokenPair = (payload: JWTPayload): TokenPair => {
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  // Calculate expiration time in seconds (15 minutes = 900 seconds)
  const expiresIn = 15 * 60;

  return {
    accessToken,
    refreshToken,
    expiresIn,
  };
};

/**
 * Verifies and decodes a JWT token
 *
 * @param token - JWT token string to verify
 * @returns Decoded token payload
 * @throws Error if token is invalid or expired
 *
 * @example
 * ```typescript
 * try {
 *   const payload = verifyToken(token);
 *   console.log(payload.userId, payload.role);
 * } catch (error) {
 *   console.error("Invalid token:", error.message);
 * }
 * ```
 */
export const verifyToken = (token: string): JWTPayload => {
  try {
    const decoded = jwt.verify(token, jwtConfig.secret, {
      issuer: jwtConfig.issuer,
      audience: jwtConfig.audience,
    }) as JWTPayload;

    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error("Token has expired");
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error("Invalid token");
    }
    throw new Error("Token verification failed");
  }
};

/**
 * Decodes a JWT token without verifying its signature
 * Useful for extracting information from expired tokens
 *
 * @param token - JWT token string to decode
 * @returns Decoded token payload or null if invalid
 *
 * @example
 * ```typescript
 * const payload = decodeToken(expiredToken);
 * if (payload) {
 *   console.log("Token was for user:", payload.userId);
 * }
 * ```
 */
export const decodeToken = (token: string): JWTPayload | null => {
  try {
    const decoded = jwt.decode(token) as JWTPayload;
    return decoded;
  } catch (error) {
    return null;
  }
};

/**
 * Extracts token from Authorization header
 *
 * @param authHeader - Authorization header value (e.g., "Bearer token123")
 * @returns Extracted token or null if invalid format
 *
 * @example
 * ```typescript
 * const token = extractTokenFromHeader(request.headers.authorization);
 * if (token) {
 *   const payload = verifyToken(token);
 * }
 * ```
 */
export const extractTokenFromHeader = (authHeader?: string): string | null => {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return null;
  }

  return parts[1] ?? null;
};

/**
 * Checks if a token is expired without verifying signature
 *
 * @param token - JWT token string to check
 * @returns True if token is expired, false otherwise
 *
 * @example
 * ```typescript
 * if (isTokenExpired(token)) {
 *   console.log("Token needs refresh");
 * }
 * ```
 */
export const isTokenExpired = (token: string): boolean => {
  try {
    const decoded = jwt.decode(token) as any;
    if (!decoded || !decoded.exp) {
      return true;
    }

    const currentTime = Math.floor(Date.now() / 1000);
    return decoded.exp < currentTime;
  } catch (error) {
    return true;
  }
};
