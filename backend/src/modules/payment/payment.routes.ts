import { Elysia } from "elysia";
import { z } from "zod";
import { paymentService, PaymentError } from "./payment.service";
import { verifyToken, extractTokenFromHeader } from "@common/utils/jwt.util";
import { errorResponse } from "@common/utils/response.util";

const zodMessage = (error: z.ZodError): string =>
  error.errors.map((e) => e.message).join("; ");

const requireAuth = (headers: Record<string, string | null>) => {
  const token = extractTokenFromHeader(headers.authorization || undefined);
  if (!token) return null;
  try {
    return verifyToken(token);
  } catch {
    return null;
  }
};

const confirmSchema = z.object({
  paymentMethod: z.string().min(1, "paymentMethod is required"),
  cardLast4: z.string().length(4).optional(),
});

/**
 * Payment routes mounted at /api/v1/payments — all require a Bearer token.
 */
export const paymentRoutes = new Elysia({ prefix: "/api/v1/payments", tags: ["Payments"] })
  .onError(({ error, set }) => {
    if (error instanceof PaymentError) {
      set.status = error.statusCode;
      return errorResponse(error.message, error.code);
    }
    console.error("❌ Payment route error:", error);
    set.status = 500;
    return errorResponse("Internal server error", "INTERNAL_ERROR");
  })
  .post(
    "/intent/:bookingId",
    async ({ params, set, headers }) => {
      const auth = requireAuth(headers as never);
      if (!auth) {
        set.status = 401;
        return errorResponse("Authorization token is required", "UNAUTHORIZED");
      }
      return {
        success: true,
        message: "Payment intent created",
        data: await paymentService.createIntent(auth.userId, params.bookingId),
      };
    },
    { detail: { summary: "Create/retrieve payment intent for a booking" } }
  )
  .post(
    "/confirm/:bookingId",
    async ({ params, set, headers, body }) => {
      const auth = requireAuth(headers as never);
      if (!auth) {
        set.status = 401;
        return errorResponse("Authorization token is required", "UNAUTHORIZED");
      }
      const parsed = confirmSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return errorResponse(zodMessage(parsed.error), "VALIDATION_ERROR");
      }
      return {
        success: true,
        message: "Payment completed",
        data: await paymentService.confirmPayment(auth.userId, params.bookingId, {
          paymentMethod: parsed.data.paymentMethod,
          ...(parsed.data.cardLast4 !== undefined ? { cardLast4: parsed.data.cardLast4 } : {}),
        }),
      };
    },
    { detail: { summary: "Confirm payment and confirm the booking" } }
  );
