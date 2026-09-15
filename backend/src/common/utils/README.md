# Authentication Utilities

This directory contains core authentication and cryptographic utilities for the CinePlus backend application.

## Overview

The authentication utilities provide secure, production-ready implementations for:

- **JWT Token Management**: Access and refresh token generation/validation
- **Password Hashing**: bcrypt-based password hashing with cost factor 12
- **Data Encryption**: AES-256-CBC encryption for sensitive data
- **Token Generation**: Cryptographically secure random token generation

## Modules

### JWT Utilities (`jwt.util.ts`)

Handles JSON Web Token operations for user authentication and session management.

#### Key Features

- **Access Tokens**: 15-minute expiration for API authentication
- **Refresh Tokens**: 7-day expiration for token renewal
- **Token Verification**: Signature validation with issuer/audience checks
- **Token Extraction**: Helper for extracting tokens from Authorization headers

#### Usage Examples

```typescript
import { generateTokenPair, verifyToken, extractTokenFromHeader } from "@common/utils";

// Generate tokens for a user
const tokens = generateTokenPair({
  userId: "user123",
  email: "user@example.com",
  role: "CUSTOMER",
  sessionId: "session123",
});

console.log(tokens.accessToken); // JWT access token
console.log(tokens.refreshToken); // JWT refresh token
console.log(tokens.expiresIn); // 900 (seconds)

// Verify a token
try {
  const payload = verifyToken(accessToken);
  console.log(payload.userId, payload.role);
} catch (error) {
  console.error("Invalid token:", error.message);
}

// Extract token from request header
const token = extractTokenFromHeader(request.headers.authorization);
if (token) {
  const payload = verifyToken(token);
}
```

#### API Reference

##### `generateAccessToken(payload: JWTPayload): string`

Generates a JWT access token with 15-minute expiration.

**Parameters:**

- `payload`: User information (userId, email, role, sessionId)

**Returns:** JWT token string

##### `generateRefreshToken(payload: JWTPayload): string`

Generates a JWT refresh token with 7-day expiration.

**Parameters:**

- `payload`: User information (userId, email, role, sessionId)

**Returns:** JWT token string

##### `generateTokenPair(payload: JWTPayload): TokenPair`

Generates both access and refresh tokens.

**Parameters:**

- `payload`: User information

**Returns:** Object with `accessToken`, `refreshToken`, and `expiresIn`

##### `verifyToken(token: string): JWTPayload`

Verifies and decodes a JWT token.

**Parameters:**

- `token`: JWT token string

**Returns:** Decoded payload

**Throws:** Error if token is invalid or expired

##### `decodeToken(token: string): JWTPayload | null`

Decodes a token without verifying signature (useful for expired tokens).

**Parameters:**

- `token`: JWT token string

**Returns:** Decoded payload or null

##### `extractTokenFromHeader(authHeader?: string): string | null`

Extracts token from "Bearer token" format.

**Parameters:**

- `authHeader`: Authorization header value

**Returns:** Token string or null

##### `isTokenExpired(token: string): boolean`

Checks if a token is expired without verifying signature.

**Parameters:**

- `token`: JWT token string

**Returns:** True if expired, false otherwise

---

### Crypto Utilities (`crypto.util.ts`)

Provides cryptographic functions for password hashing, data encryption, and token generation.

#### Key Features

- **bcrypt Password Hashing**: Cost factor 12 (as per security requirements)
- **AES-256-CBC Encryption**: Industry-standard encryption for sensitive data
- **Secure Token Generation**: Cryptographically secure random tokens
- **SHA-256 Hashing**: One-way hashing for data integrity

#### Usage Examples

```typescript
import {
  hashPassword,
  comparePassword,
  encrypt,
  decrypt,
  encryptObject,
  decryptObject,
  generateRandomToken,
  generateSecureRandomString,
} from "@common/utils";

// Password hashing
const hashedPassword = await hashPassword("userPassword123");
const isValid = await comparePassword("userPassword123", hashedPassword);

// Data encryption
const secret = process.env.ENCRYPTION_KEY; // Must be 32+ characters
const { encrypted, iv } = await encrypt("sensitive data", secret);
const decrypted = await decrypt(encrypted, iv, secret);

// Object encryption (for complex data)
const sensitiveData = {
  cardNumber: "1234-5678-9012-3456",
  cvv: "123",
};
const result = await encryptObject(sensitiveData, secret);
const original = await decryptObject(result.encrypted, result.iv, secret);

// Token generation
const resetToken = generateRandomToken(64); // 64-character hex token
const bookingRef = generateSecureRandomString(8, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789");
const otp = generateSecureRandomString(6, "0123456789");
```

#### API Reference

##### Password Hashing

###### `hashPassword(password: string): Promise<string>`

Hashes a password using bcrypt with cost factor 12.

**Parameters:**

- `password`: Plain text password

**Returns:** Bcrypt hash string

###### `comparePassword(password: string, hash: string): Promise<boolean>`

Verifies a password against a bcrypt hash.

**Parameters:**

- `password`: Plain text password
- `hash`: Bcrypt hash to compare against

**Returns:** True if password matches, false otherwise

##### AES-256 Encryption

###### `encrypt(text: string, secret: string): Promise<EncryptionResult>`

Encrypts text using AES-256-CBC.

**Parameters:**

- `text`: Plain text to encrypt
- `secret`: Encryption key (minimum 32 characters)

**Returns:** Object with `encrypted` (hex) and `iv` (hex)

**Throws:** Error if secret is too short

###### `decrypt(encrypted: string, iv: string, secret: string): Promise<string>`

Decrypts AES-256-CBC encrypted data.

**Parameters:**

- `encrypted`: Encrypted data in hex format
- `iv`: Initialization vector in hex format
- `secret`: Encryption key (same as used for encryption)

**Returns:** Decrypted plain text

**Throws:** Error if decryption fails

###### `encryptObject(data: any, secret: string): Promise<EncryptionResult>`

Encrypts an object by converting to JSON first.

**Parameters:**

- `data`: Object to encrypt
- `secret`: Encryption key

**Returns:** Object with `encrypted` and `iv`

###### `decryptObject<T>(encrypted: string, iv: string, secret: string): Promise<T>`

Decrypts data back into an object.

**Parameters:**

- `encrypted`: Encrypted data in hex format
- `iv`: Initialization vector in hex format
- `secret`: Encryption key

**Returns:** Decrypted object

##### Token Generation

###### `generateRandomToken(length?: number): string`

Generates a cryptographically secure random token.

**Parameters:**

- `length`: Token length (default: 32)

**Returns:** Random hex string

###### `generateSecureRandomString(length: number, charset?: string): string`

Generates a random string with custom character set.

**Parameters:**

- `length`: String length
- `charset`: Character set (default: alphanumeric)

**Returns:** Random string

###### `hashSHA256(text: string): string`

Hashes a string using SHA-256.

**Parameters:**

- `text`: Text to hash

**Returns:** SHA-256 hash in hex format

---

## Security Considerations

### Password Hashing

- **Cost Factor**: bcrypt uses cost factor 12 (configurable via `BCRYPT_ROUNDS` env var)
- **Salt**: bcrypt automatically generates unique salts for each hash
- **Timing**: Hashing is intentionally slow (~400-800ms) to prevent brute force attacks

### Data Encryption

- **Algorithm**: AES-256-CBC (industry standard)
- **Key Derivation**: Uses scrypt for key derivation from secret
- **IV**: Unique initialization vector for each encryption
- **Secret Length**: Minimum 32 characters required

### Token Generation

- **Randomness**: Uses Node.js `crypto.randomBytes()` for cryptographic randomness
- **Uniqueness**: Tokens are statistically unique (collision probability negligible)
- **Length**: Longer tokens provide more entropy (64+ characters recommended for sensitive operations)

## Environment Variables

The utilities rely on the following environment variables:

```env
# JWT Configuration
JWT_SECRET=your-secret-key-min-32-chars
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Security
BCRYPT_ROUNDS=12

# Encryption (for sensitive data)
ENCRYPTION_KEY=your-encryption-key-min-32-chars
```

## Testing

Comprehensive unit tests are available:

```bash
# Run JWT tests
bun test tests/unit/utils/jwt.util.test.ts

# Run crypto tests
bun test tests/unit/utils/crypto.util.test.ts

# Run all utility tests
bun test tests/unit/utils/
```

## Integration with Application

### Authentication Flow

```typescript
// 1. User Registration
const hashedPassword = await hashPassword(plainPassword);
// Store hashedPassword in database

// 2. User Login
const isValid = await comparePassword(plainPassword, storedHash);
if (isValid) {
  const tokens = generateTokenPair({
    userId: user.id,
    email: user.email,
    role: user.role,
    sessionId: session.id,
  });
  // Return tokens to client
}

// 3. Protected Route Access
const token = extractTokenFromHeader(request.headers.authorization);
const payload = verifyToken(token);
// Use payload.userId, payload.role for authorization

// 4. Token Refresh
const refreshPayload = verifyToken(refreshToken);
const newTokens = generateTokenPair(refreshPayload);
// Return new tokens to client
```

### Sensitive Data Storage

```typescript
// Encrypt before storing
const secret = process.env.ENCRYPTION_KEY;
const { encrypted, iv } = await encryptObject({ cardNumber, cvv, expiry }, secret);
// Store encrypted and iv in database

// Decrypt when needed
const decrypted = await decryptObject(storedEncrypted, storedIv, secret);
```

## Performance Considerations

- **bcrypt**: ~400-800ms per hash (intentionally slow for security)
- **AES-256**: ~1-10ms for typical data sizes
- **JWT**: <1ms for generation/verification
- **Token Generation**: <1ms

For high-throughput scenarios:

- Cache JWT verification results (with short TTL)
- Use connection pooling for database operations
- Consider async/parallel processing for bulk operations

## Best Practices

1. **Never log sensitive data**: Passwords, tokens, encryption keys
2. **Rotate secrets regularly**: JWT secrets, encryption keys
3. **Use environment variables**: Never hardcode secrets
4. **Validate input**: Always validate before encryption/hashing
5. **Handle errors gracefully**: Don't expose internal error details
6. **Use HTTPS**: Always transmit tokens over secure connections
7. **Implement rate limiting**: Prevent brute force attacks
8. **Store IVs with encrypted data**: Required for decryption

## Related Documentation

- [Authentication Middleware](../middleware/auth.middleware.ts)
- [RBAC Middleware](../middleware/rbac.middleware.ts)
- [JWT Configuration](../../config/jwt.ts)
- [Environment Configuration](../../config/env.ts)

## Support

For issues or questions:

- Check test files for usage examples
- Review inline JSDoc comments
- Consult the design document for architecture details
