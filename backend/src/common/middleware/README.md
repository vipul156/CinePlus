# Authentication Middleware

This directory contains authentication and authorization middleware for the CinePlus backend.

## Overview

The authentication middleware provides JWT-based authentication with Redis session validation and role-based access control (RBAC). It implements graceful degradation when Redis is unavailable, ensuring the application continues to function with JWT validation alone.

## Features

- **JWT Authentication**: Validates JWT tokens from Authorization headers
- **Session Validation**: Validates active sessions against Redis
- **Role-Based Authorization**: Supports three user roles (CUSTOMER, THEATER_OWNER, ADMIN)
- **Graceful Degradation**: Continues to work when Redis is unavailable
- **Optional Authentication**: Supports routes that work with or without authentication
- **Session Management**: Helper functions for storing, validating, and invalidating sessions

## Requirements Implemented

- **2.1**: Support three user roles (Customer, Theater_Owner, Admin)
- **2.2**: Verify user has required role for actions
- **2.4**: Include role information in JWT claims

## Usage

### Basic Authentication

Protect routes that require authentication:

```typescript
import { Elysia } from "elysia";
import { authMiddleware, type AuthContext } from "@common/middleware/auth.middleware";

const app = new Elysia().get("/profile", authMiddleware, (context: AuthContext) => {
  return {
    userId: context.user.userId,
    email: context.user.email,
    role: context.user.role,
  };
});
```

### Role-Based Authorization

Restrict routes to specific roles:

```typescript
import { authMiddleware, requireRole, requireAdmin } from "@common/middleware/auth.middleware";

const app = new Elysia()
  // Only admins can access
  .get("/admin/users", authMiddleware, requireAdmin(), (context) => {
    return { users: [] };
  })

  // Theater owners and admins can access
  .post("/theaters", authMiddleware, requireRole(["THEATER_OWNER", "ADMIN"]), (context) => {
    return { success: true };
  });
```

### Role Guard Shortcuts

Use convenient shortcuts for common role checks:

```typescript
import {
  requireCustomer,
  requireTheaterOwner,
  requireAdmin,
  requireTheaterOwnerOrAdmin,
} from "@common/middleware/auth.middleware";

const app = new Elysia()
  .get("/bookings", authMiddleware, requireCustomer(), handler)
  .post("/theaters", authMiddleware, requireTheaterOwner(), handler)
  .get("/admin/analytics", authMiddleware, requireAdmin(), handler)
  .put("/movies/:id", authMiddleware, requireTheaterOwnerOrAdmin(), handler);
```

### Optional Authentication

For routes that behave differently for authenticated vs unauthenticated users:

```typescript
import { optionalAuth, type AuthContext } from "@common/middleware/auth.middleware";

const app = new Elysia().get("/movies", optionalAuth, (context: Context) => {
  const authContext = context as AuthContext;

  if (authContext.user) {
    // Return personalized recommendations
    return getPersonalizedMovies(authContext.user.userId);
  } else {
    // Return generic trending movies
    return getTrendingMovies();
  }
});
```

## Session Management

### Store Session

Store a session in Redis during login:

```typescript
import { storeSession } from "@common/middleware/auth.middleware";

const sessionData = {
  userId: user.id,
  createdAt: new Date(),
  ipAddress: request.ip,
  userAgent: request.headers.get("user-agent"),
};

await storeSession(sessionId, sessionData);
```

### Validate Session

Check if a session is still active:

```typescript
import { validateSession } from "@common/middleware/auth.middleware";

const isValid = await validateSession(sessionId);
if (!isValid) {
  throw new Error("Session expired");
}
```

### Invalidate Session

Log out a user by invalidating their session:

```typescript
import { invalidateSession } from "@common/middleware/auth.middleware";

await invalidateSession(sessionId);
```

### Invalidate All User Sessions

Invalidate all sessions for a user (e.g., after password reset):

```typescript
import { invalidateAllUserSessions } from "@common/middleware/auth.middleware";

await invalidateAllUserSessions(userId);
```

## Error Handling

The middleware throws two types of errors:

### AuthenticationError (401)

Thrown when authentication fails:

- Missing or invalid token
- Expired token
- Invalid session

```typescript
try {
  await authMiddleware(context);
} catch (error) {
  if (error instanceof AuthenticationError) {
    return { error: error.message, statusCode: error.statusCode };
  }
}
```

### AuthorizationError (403)

Thrown when user doesn't have required role:

```typescript
try {
  await requireAdmin()(context);
} catch (error) {
  if (error instanceof AuthorizationError) {
    return { error: error.message, statusCode: error.statusCode };
  }
}
```

## Graceful Degradation

When Redis is unavailable:

- JWT tokens are still validated
- Session validation is skipped with a warning
- Application continues to function
- Console warnings are logged

This ensures high availability even when Redis is down.

## Testing

Comprehensive unit tests are available in:

```
tests/unit/common/middleware/auth.middleware.test.ts
```

Run tests with:

```bash
bun test tests/unit/common/middleware/auth.middleware.test.ts
```

## Security Considerations

1. **Token Expiration**: Access tokens expire after 15 minutes
2. **Session Validation**: Sessions are validated on every request (when Redis is available)
3. **Secure Headers**: Always use HTTPS in production
4. **Token Storage**: Never store tokens in localStorage (use httpOnly cookies)
5. **Session Rotation**: Implement refresh token rotation for enhanced security

## Related Files

- `src/common/utils/jwt.util.ts` - JWT token generation and validation
- `src/cache/cache.service.ts` - Redis cache service
- `src/config/jwt.ts` - JWT configuration
- `tests/unit/common/middleware/auth.middleware.test.ts` - Unit tests
