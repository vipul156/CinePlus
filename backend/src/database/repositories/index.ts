/**
 * Repository Layer Index
 *
 * This file exports all repository instances for easy access throughout the application.
 * Repositories abstract database operations using Prisma and provide a clean interface
 * for data access with support for:
 * - CRUD operations
 * - Complex queries and filtering
 * - Pagination
 * - Geospatial queries (Theater)
 * - Search capabilities (Movie)
 * - Analytics and statistics
 */

export { userRepository, UserRepository } from "./user.repository";
export { bookingRepository, BookingRepository } from "./booking.repository";
export { movieRepository, MovieRepository } from "./movie.repository";
export { theaterRepository, TheaterRepository } from "./theater.repository";
export { paymentRepository, PaymentRepository } from "./payment.repository";

// Export types
export type { CreateUserData, UpdateUserData, UserFilters } from "./user.repository";

export type { CreateBookingData, UpdateBookingData, BookingFilters } from "./booking.repository";

export type {
  CreateMovieData,
  UpdateMovieData,
  MovieSearchFilters,
  MovieSortOptions,
} from "./movie.repository";

export type {
  CreateTheaterData,
  UpdateTheaterData,
  TheaterFilters,
  CreateScreenData,
  UpdateScreenData,
} from "./theater.repository";

export type {
  CreatePaymentData,
  UpdatePaymentData,
  PaymentFilters,
  CreateTransactionData,
} from "./payment.repository";
