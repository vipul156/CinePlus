import { Elysia } from "elysia";
import { authService, AuthError, type PublicUser } from "./auth.service";
import { registerSchema, loginSchema, refreshSchema, logoutSchema } from "./auth.schema";
import { verifyToken, extractTokenFromHeader } from "@common/utils/jwt.util";
import { errorResponse } from "@common/utils/response.util";

/**
 * Formats zod errors into a single readable message
 */
const zodMessage = (error: import("zod").ZodError): string =>
  error.errors.map((e) => e.message).join("; ");

/**
 * Auth routes mounted at /api/v1/auth
 *
 * Response envelope follows the project design spec:
 * { success, message, data }
 */
export const authRoutes = new Elysia({ prefix: "/api/v1/auth", tags: ["Auth"] })
  .onError(({ code, error, set }) => {
    if (error instanceof AuthError) {
      set.status = error.statusCode;
      return errorResponse(error.message, error.code);
    }
    console.error(`❌ Auth route error [${code}]:`, error);
    set.status = 500;
    return errorResponse("Internal server error", "INTERNAL_ERROR");
  })
  .post(
    "/register",
    async ({ body, set, request }) => {
      const parsed = registerSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return errorResponse(zodMessage(parsed.error), "VALIDATION_ERROR");
      }

      const meta = {
        ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
        userAgent: request.headers.get("user-agent") || "unknown",
      };

      const { user, tokens } = await authService.register(parsed.data, meta);
      set.status = 201;
      return {
        success: true,
        message: "Account created successfully",
        data: { user, ...tokens },
      };
    },
    {
      detail: {
        summary: "Register a new account",
        description: "Creates a customer account and returns the user with access/refresh tokens",
      },
    }
  )
  .post(
    "/login",
    async ({ body, set, request }) => {
      const parsed = loginSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return errorResponse(zodMessage(parsed.error), "VALIDATION_ERROR");
      }

      const meta = {
        ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
        userAgent: request.headers.get("user-agent") || "unknown",
      };

      const { user, tokens } = await authService.login(parsed.data, meta);
      return {
        success: true,
        message: "Login successful",
        data: { user, ...tokens },
      };
    },
    {
      detail: {
        summary: "Login with email and password",
        description: "Returns the user with a fresh access/refresh token pair",
      },
    }
  )
  .post(
    "/refresh",
    async ({ body, set, request }) => {
      const parsed = refreshSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return errorResponse(zodMessage(parsed.error), "VALIDATION_ERROR");
      }

      const meta = {
        ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
        userAgent: request.headers.get("user-agent") || "unknown",
      };

      const { user, tokens } = await authService.refresh(parsed.data.refreshToken, meta);
      return {
        success: true,
        message: "Token refreshed",
        data: { user, ...tokens },
      };
    },
    {
      detail: {
        summary: "Refresh access token",
        description: "Rotates the refresh token and returns a new token pair",
      },
    }
  )
  .post(
    "/logout",
    async ({ body, set, headers }) => {
      const parsed = logoutSchema.safeParse(body ?? {});
      if (!parsed.success) {
        set.status = 400;
        return errorResponse(zodMessage(parsed.error), "VALIDATION_ERROR");
      }

      // Identify the user from the (possibly expired) access token if present
      let userId: string | undefined;
      const token = extractTokenFromHeader(headers.authorization);
      if (token) {
        try {
          const payload = verifyToken(token);
          userId = payload.userId;
        } catch {
          // Access token may already be expired; refresh token is enough to log out
        }
      }

      await authService.logout(parsed.data.refreshToken || "", userId, parsed.data.logoutAll);

      set.status = 200;
      return { success: true, message: "Logged out successfully" };
    },
    {
      detail: {
        summary: "Logout",
        description: "Revokes the given refresh token session; pass logoutAll to revoke every session",
      },
    }
  )
  .get(
    "/me",
    async ({ headers, set }) => {
      const token = extractTokenFromHeader(headers.authorization);
      if (!token) {
        set.status = 401;
        return errorResponse("Authorization token is required", "UNAUTHORIZED");
      }

      try {
        const payload = verifyToken(token);
        const user: PublicUser = await authService.getProfile(payload.userId);
        return { success: true, message: "User fetched", data: { user } };
      } catch (error) {
        set.status = 401;
        const message = error instanceof Error ? error.message : "Invalid token";
        return errorResponse(message, "UNAUTHORIZED");
      }
    },
    {
      detail: {
        summary: "Get current user",
        description: "Returns the profile of the authenticated user (requires Bearer access token)",
      },
    }
  );
