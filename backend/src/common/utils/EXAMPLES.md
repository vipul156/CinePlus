# Authentication Utilities - Usage Examples

This document provides practical examples of using the authentication utilities in real-world scenarios.

## Table of Contents

1. [User Registration Flow](#user-registration-flow)
2. [User Login Flow](#user-login-flow)
3. [Token Refresh Flow](#token-refresh-flow)
4. [Protected Route Authentication](#protected-route-authentication)
5. [Password Reset Flow](#password-reset-flow)
6. [Sensitive Data Encryption](#sensitive-data-encryption)
7. [Social Provider Token Storage](#social-provider-token-storage)
8. [Booking Reference Generation](#booking-reference-generation)

---

## User Registration Flow

```typescript
import { hashPassword, generateRandomToken } from "@common/utils";
import { prisma } from "@database/prisma.service";

async function registerUser(email: string, password: string, name: string) {
  // 1. Hash the password with bcrypt (cost factor 12)
  const hashedPassword = await hashPassword(password);

  // 2. Generate email verification token
  const verificationToken = generateRandomToken(64);
  const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  // 3. Create user in database
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
      isEmailVerified: false,
      // Store verification token (should be hashed in production)
      // verificationToken: await hashSHA256(verificationToken),
    },
  });

  // 4. Send verification email (implementation not shown)
  // await sendVerificationEmail(email, verificationToken);

  return {
    userId: user.id,
    email: user.email,
    message: "Registration successful. Please verify your email.",
  };
}
```

---

## User Login Flow

```typescript
import { comparePassword, generateTokenPair, type JWTPayload } from "@common/utils";
import { prisma } from "@database/prisma.service";
import { redis } from "@cache/redis.service";

async function loginUser(email: string, password: string, ipAddress: string) {
  // 1. Find user by email
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("Invalid credentials");
  }

  // 2. Check if account is locked
  if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
    throw new Error("Account is temporarily locked. Please try again later.");
  }

  // 3. Verify password
  const isValidPassword = await comparePassword(password, user.password!);

  if (!isValidPassword) {
    // Increment failed login attempts
    const failedAttempts = user.failedLoginAttempts + 1;

    // Lock account after 3 failed attempts
    if (failedAttempts >= 3) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: failedAttempts,
          accountLockedUntil: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
        },
      });
      throw new Error("Account locked due to multiple failed login attempts");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: failedAttempts },
    });

    throw new Error("Invalid credentials");
  }

  // 4. Reset failed login attempts
  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      accountLockedUntil: null,
      lastLoginAt: new Date(),
    },
  });

  // 5. Create session
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      ipAddress,
      userAgent: "User-Agent-String",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      refreshToken: "", // Will be updated below
    },
  });

  // 6. Generate JWT tokens
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    sessionId: session.id,
  };

  const tokens = generateTokenPair(payload);

  // 7. Update session with refresh token
  await prisma.session.update({
    where: { id: session.id },
    data: { refreshToken: tokens.refreshToken },
  });

  // 8. Store session in Redis for fast lookup
  await redis.setex(
    `session:${session.id}`,
    7 * 24 * 60 * 60, // 7 days
    JSON.stringify({ userId: user.id, email: user.email, role: user.role })
  );

  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresIn: tokens.expiresIn,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}
```

---

## Token Refresh Flow

```typescript
import { verifyToken, generateTokenPair } from "@common/utils";
import { prisma } from "@database/prisma.service";

async function refreshAccessToken(refreshToken: string) {
  // 1. Verify refresh token
  let payload;
  try {
    payload = verifyToken(refreshToken);
  } catch (error) {
    throw new Error("Invalid or expired refresh token");
  }

  // 2. Verify session exists and matches
  const session = await prisma.session.findFirst({
    where: {
      id: payload.sessionId,
      refreshToken: refreshToken,
      expiresAt: { gt: new Date() },
    },
    include: { user: true },
  });

  if (!session) {
    throw new Error("Session not found or expired");
  }

  // 3. Generate new token pair
  const newTokens = generateTokenPair({
    userId: session.userId,
    email: session.user.email,
    role: session.user.role,
    sessionId: session.id,
  });

  // 4. Rotate refresh token (invalidate old one)
  await prisma.session.update({
    where: { id: session.id },
    data: { refreshToken: newTokens.refreshToken },
  });

  return {
    accessToken: newTokens.accessToken,
    refreshToken: newTokens.refreshToken,
    expiresIn: newTokens.expiresIn,
  };
}
```

---

## Protected Route Authentication

```typescript
import { extractTokenFromHeader, verifyToken } from "@common/utils";
import { redis } from "@cache/redis.service";

async function authenticateRequest(authHeader?: string) {
  // 1. Extract token from header
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    throw new Error("No authentication token provided");
  }

  // 2. Verify token
  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    throw new Error("Invalid or expired token");
  }

  // 3. Check if session is still valid in Redis
  const sessionData = await redis.get(`session:${payload.sessionId}`);

  if (!sessionData) {
    throw new Error("Session expired or invalid");
  }

  // 4. Return authenticated user info
  return {
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    sessionId: payload.sessionId,
  };
}

// Usage in route handler
async function getBookingHistory(request: Request) {
  const user = await authenticateRequest(request.headers.get("authorization"));

  // User is authenticated, proceed with business logic
  const bookings = await prisma.booking.findMany({
    where: { userId: user.userId },
  });

  return bookings;
}
```

---

## Password Reset Flow

```typescript
import { generateRandomToken, hashSHA256, hashPassword } from "@common/utils";
import { prisma } from "@database/prisma.service";
import { redis } from "@cache/redis.service";

// Step 1: Request password reset
async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    // Don't reveal if user exists
    return { message: "If the email exists, a reset link has been sent" };
  }

  // Generate reset token
  const resetToken = generateRandomToken(64);
  const tokenHash = hashSHA256(resetToken);

  // Store token hash in Redis with 1-hour expiration
  await redis.setex(
    `password-reset:${tokenHash}`,
    60 * 60, // 1 hour
    user.id
  );

  // Send reset email (implementation not shown)
  // await sendPasswordResetEmail(email, resetToken);

  return { message: "If the email exists, a reset link has been sent" };
}

// Step 2: Reset password with token
async function resetPassword(token: string, newPassword: string) {
  // Hash the token to look it up
  const tokenHash = hashSHA256(token);

  // Get user ID from Redis
  const userId = await redis.get(`password-reset:${tokenHash}`);

  if (!userId) {
    throw new Error("Invalid or expired reset token");
  }

  // Get user and check password history
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error("User not found");
  }

  // Check if new password matches any of last 5 passwords
  for (const oldHash of user.passwordHistory) {
    const matches = await comparePassword(newPassword, oldHash);
    if (matches) {
      throw new Error("Cannot reuse recent passwords");
    }
  }

  // Hash new password
  const hashedPassword = await hashPassword(newPassword);

  // Update password and history
  const updatedHistory = [hashedPassword, ...user.passwordHistory].slice(0, 5);

  await prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedPassword,
      passwordHistory: updatedHistory,
      lastPasswordChange: new Date(),
    },
  });

  // Invalidate the reset token
  await redis.del(`password-reset:${tokenHash}`);

  // Invalidate all user sessions
  await prisma.session.deleteMany({
    where: { userId },
  });

  return { message: "Password reset successful" };
}
```

---

## Sensitive Data Encryption

```typescript
import { encryptObject, decryptObject } from "@common/utils";
import { env } from "@config/env";

// Encrypting payment information
async function storePaymentMethod(userId: string, cardDetails: any) {
  const secret = env.ENCRYPTION_KEY; // Must be 32+ characters

  // Encrypt sensitive card data
  const { encrypted, iv } = await encryptObject(
    {
      cardNumber: cardDetails.cardNumber,
      cvv: cardDetails.cvv,
      expiryMonth: cardDetails.expiryMonth,
      expiryYear: cardDetails.expiryYear,
    },
    secret
  );

  // Store encrypted data in database
  await prisma.paymentMethod.create({
    data: {
      userId,
      cardHolderName: cardDetails.cardHolderName, // Not sensitive
      lastFourDigits: cardDetails.cardNumber.slice(-4), // For display
      encryptedData: encrypted,
      encryptionIv: iv,
      cardType: cardDetails.cardType,
    },
  });
}

// Decrypting payment information
async function getPaymentMethod(paymentMethodId: string) {
  const secret = env.ENCRYPTION_KEY;

  const paymentMethod = await prisma.paymentMethod.findUnique({
    where: { id: paymentMethodId },
  });

  if (!paymentMethod) {
    throw new Error("Payment method not found");
  }

  // Decrypt sensitive data
  const decryptedData = await decryptObject(
    paymentMethod.encryptedData,
    paymentMethod.encryptionIv,
    secret
  );

  return {
    id: paymentMethod.id,
    cardHolderName: paymentMethod.cardHolderName,
    lastFourDigits: paymentMethod.lastFourDigits,
    cardType: paymentMethod.cardType,
    // Only return decrypted data when absolutely necessary
    fullCardNumber: decryptedData.cardNumber,
  };
}
```

---

## Social Provider Token Storage

```typescript
import { encryptObject, decryptObject } from "@common/utils";
import { env } from "@config/env";

// Store OAuth tokens securely
async function storeSocialProviderTokens(
  userId: string,
  provider: "google" | "facebook",
  tokens: { accessToken: string; refreshToken?: string }
) {
  const secret = env.ENCRYPTION_KEY;

  // Encrypt tokens
  const { encrypted, iv } = await encryptObject(tokens, secret);

  // Get existing social providers data
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  const socialProviders = user?.socialProviders || {};

  // Update with encrypted tokens
  socialProviders[provider] = {
    id: tokens.providerId,
    encryptedTokens: encrypted,
    encryptionIv: iv,
    connectedAt: new Date().toISOString(),
  };

  await prisma.user.update({
    where: { id: userId },
    data: { socialProviders },
  });
}

// Retrieve and decrypt social tokens
async function getSocialProviderTokens(userId: string, provider: "google" | "facebook") {
  const secret = env.ENCRYPTION_KEY;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  const providerData = user?.socialProviders?.[provider];

  if (!providerData) {
    throw new Error(`${provider} not connected`);
  }

  // Decrypt tokens
  const tokens = await decryptObject(
    providerData.encryptedTokens,
    providerData.encryptionIv,
    secret
  );

  return tokens;
}
```

---

## Booking Reference Generation

```typescript
import { generateSecureRandomString } from "@common/utils";

// Generate unique booking reference
function generateBookingReference(): string {
  // Format: ABC12345 (3 letters + 5 numbers)
  const letters = generateSecureRandomString(3, "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  const numbers = generateSecureRandomString(5, "0123456789");

  return `${letters}${numbers}`;
}

// Generate OTP for verification
function generateOTP(): string {
  return generateSecureRandomString(6, "0123456789");
}

// Generate QR code data for ticket
function generateTicketQRData(bookingId: string): string {
  const timestamp = Date.now();
  const random = generateSecureRandomString(8);

  return `CINEPLUS:${bookingId}:${timestamp}:${random}`;
}

// Usage in booking creation
async function createBooking(userId: string, showtimeId: string, seatIds: string[]) {
  const bookingReference = generateBookingReference();

  const booking = await prisma.booking.create({
    data: {
      userId,
      showtimeId,
      seatIds,
      bookingReference,
      bookingState: "pending",
      // ... other fields
    },
  });

  return booking;
}
```

---

## Best Practices Summary

1. **Always hash passwords** before storing in database
2. **Use bcrypt for passwords** (not SHA-256 or other fast hashes)
3. **Encrypt sensitive data** (payment info, SSN, etc.) before storage
4. **Store encryption IVs** alongside encrypted data
5. **Rotate refresh tokens** on each use
6. **Invalidate sessions** on password change
7. **Use secure random tokens** for verification/reset flows
8. **Never log sensitive data** (passwords, tokens, encryption keys)
9. **Validate token expiration** before processing
10. **Implement rate limiting** on authentication endpoints

---

## Error Handling

```typescript
import { verifyToken } from "@common/utils";

function handleAuthError(error: unknown) {
  if (error instanceof Error) {
    switch (error.message) {
      case "Token has expired":
        return { status: 401, message: "Token expired. Please refresh." };
      case "Invalid token":
        return { status: 401, message: "Invalid authentication token." };
      case "Token verification failed":
        return { status: 401, message: "Authentication failed." };
      default:
        return { status: 500, message: "Internal server error." };
    }
  }
  return { status: 500, message: "Unknown error occurred." };
}

// Usage
try {
  const payload = verifyToken(token);
  // Process authenticated request
} catch (error) {
  const errorResponse = handleAuthError(error);
  return Response.json(errorResponse, { status: errorResponse.status });
}
```
