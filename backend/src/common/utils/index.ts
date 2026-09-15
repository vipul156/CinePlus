/**
 * Common Utilities Index
 *
 * This module exports all utility functions for easy importing throughout the application.
 */

// JWT utilities
export {
  generateAccessToken,
  generateRefreshToken,
  generateTokenPair,
  verifyToken,
  decodeToken,
  extractTokenFromHeader,
  isTokenExpired,
  type JWTPayload,
  type TokenPair,
} from "./jwt.util";

// Crypto utilities
export {
  hashPassword,
  comparePassword,
  encrypt,
  decrypt,
  encryptObject,
  decryptObject,
  generateRandomToken,
  generateSecureRandomString,
  hashSHA256,
  type EncryptionResult,
} from "./crypto.util";

// Response utilities
export * from "./response.util";
