import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { swagger } from "@elysiajs/swagger";
import { env } from "@config/env";
import { authRoutes } from "@modules/auth/auth.routes";
import { movieRoutes } from "@modules/movie/movie.routes";
import { bookingRoutes } from "@modules/booking/booking.routes";
import { paymentRoutes } from "@modules/payment/payment.routes";

export const createApp = () => {
  const app = new Elysia()
    .use(
      cors({
        origin: env.CORS_ORIGIN.split(","),
        credentials: true,
      })
    )
    .use(
      swagger({
        documentation: {
          info: {
            title: "CinePlus API Documentation",
            version: "1.0.0",
            description: "Enterprise-grade movie booking platform backend API",
          },
          tags: [
            { name: "Auth", description: "Authentication endpoints" },
            { name: "Movies", description: "Movie catalog endpoints" },
            { name: "Theaters", description: "Theater management endpoints" },
            { name: "Bookings", description: "Booking management endpoints" },
            { name: "Payments", description: "Payment processing endpoints" },
            { name: "Notifications", description: "Notification endpoints" },
            { name: "Admin", description: "Admin panel endpoints" },
          ],
        },
      })
    )
    .get("/", () => ({
      message: "CinePlus Backend API",
      version: "1.0.0",
      status: "running",
    }))
    .get("/health", () => ({
      status: "healthy",
      timestamp: new Date().toISOString(),
    }))
    .use(movieRoutes)
    .use(bookingRoutes)
    .use(paymentRoutes)
    .use(authRoutes);

  return app;
};
