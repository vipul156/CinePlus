import { Elysia } from "elysia";
import { z } from "zod";
import { bookingService, BookingError } from "./booking.service";
import { verifyToken, extractTokenFromHeader } from "@common/utils/jwt.util";
import { errorResponse } from "@common/utils/response.util";

const zodMessage = (error: z.ZodError): string =>
  error.errors.map((e) => e.message).join("; ");

/**
 * Helper: require a valid Bearer token, else respond 401.
 * Returns the JWT payload or null (route short-circuits with a 401 envelope).
 */
const requireAuth = (headers: Record<string, string | null>) => {
  const token = extractTokenFromHeader(headers.authorization || undefined);
  if (!token) return null;
  try {
    return verifyToken(token);
  } catch {
    return null;
  }
};

const createBookingSchema = z.object({
  showtimeId: z.string().min(1, "showtimeId is required"),
  seatIds: z
    .array(z.string().min(1))
    .min(1, "At least one seat is required")
    .max(10, "Maximum 10 seats per booking"),
});

/**
 * Booking routes mounted at /api/v1/bookings — all require a Bearer token.
 */
export const bookingRoutes = new Elysia({ prefix: "/api/v1/bookings", tags: ["Bookings"] })
  .onError(({ error, set }) => {
    if (error instanceof BookingError) {
      set.status = error.statusCode;
      return errorResponse(error.message, error.code);
    }
    console.error("❌ Booking route error:", error);
    set.status = 500;
    return errorResponse("Internal server error", "INTERNAL_ERROR");
  })
  // Public seat map for a showtime (needed before login-gated actions in the UI flow)
  .get(
    "/showtimes/:showtimeId/seats",
    async ({ params, set, headers }) => {
      const auth = requireAuth(headers as never);
      if (!auth) {
        set.status = 401;
        return errorResponse("Authorization token is required", "UNAUTHORIZED");
      }
      return {
        success: true,
        message: "Seat map fetched",
        data: await bookingService.getSeatMap(params.showtimeId),
      };
    },
    { detail: { summary: "Seat map for a showtime (auth required)" } }
  )
  .post(
    "/",
    async ({ body, set, headers }) => {
      const auth = requireAuth(headers as never);
      if (!auth) {
        set.status = 401;
        return errorResponse("Authorization token is required", "UNAUTHORIZED");
      }

      const parsed = createBookingSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return errorResponse(zodMessage(parsed.error), "VALIDATION_ERROR");
      }

      const booking = await bookingService.createBooking(auth.userId, parsed.data);
      set.status = 201;
      return { success: true, message: "Booking created", data: booking };
    },
    { detail: { summary: "Create a pending booking for selected seats" } }
  )
  .get(
    "/",
    async ({ set, headers, query }) => {
      const auth = requireAuth(headers as never);
      if (!auth) {
        set.status = 401;
        return errorResponse("Authorization token is required", "UNAUTHORIZED");
      }
      const page = Math.max(parseInt(query.page || "1", 10) || 1, 1);
      const limit = Math.min(parseInt(query.limit || "20", 10) || 20, 50);
      return {
        success: true,
        message: "Bookings fetched",
        data: await bookingService.getUserBookings(auth.userId, page, limit),
      };
    },
    { detail: { summary: "List my bookings" } }
  )
  .get(
    "/reference/:reference",
    async ({ params, set, headers }) => {
      const auth = requireAuth(headers as never);
      if (!auth) {
        set.status = 401;
        return errorResponse("Authorization token is required", "UNAUTHORIZED");
      }
      return {
        success: true,
        message: "Booking fetched",
        data: await bookingService.getBookingByReference(auth.userId, params.reference),
      };
    },
    { detail: { summary: "Get booking by reference" } }
  )
  .get(
    "/:id",
    async ({ params, set, headers }) => {
      const auth = requireAuth(headers as never);
      if (!auth) {
        set.status = 401;
        return errorResponse("Authorization token is required", "UNAUTHORIZED");
      }
      return {
        success: true,
        message: "Booking fetched",
        data: await bookingService.getBookingById(auth.userId, params.id),
      };
    },
    { detail: { summary: "Get booking by id" } }
  )
  .post(
    "/:id/cancel",
    async ({ params, set, headers, body }) => {
      const auth = requireAuth(headers as never);
      if (!auth) {
        set.status = 401;
        return errorResponse("Authorization token is required", "UNAUTHORIZED");
      }
      const reason =
        body && typeof body === "object" && "reason" in body
          ? String((body as Record<string, unknown>).reason ?? "")
          : undefined;
      return {
        success: true,
        message: "Booking cancelled",
        data: await bookingService.cancelBooking(auth.userId, params.id, reason),
      };
    },
    { detail: { summary: "Cancel a booking" } }
  );
