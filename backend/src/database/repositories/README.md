# Repository Layer

The repository layer provides a clean abstraction over database operations using Prisma ORM. Each repository encapsulates data access logic for a specific domain entity, following the Repository pattern.

## Architecture

```
Service Layer
     ↓
Repository Layer (This Layer)
     ↓
Prisma Client
     ↓
MongoDB Database
```

## Design Principles

1. **Single Responsibility**: Each repository handles one entity type
2. **Abstraction**: Services don't interact directly with Prisma
3. **Reusability**: Common query patterns are encapsulated in methods
4. **Type Safety**: Full TypeScript support with Prisma types
5. **Performance**: Optimized queries with proper indexing and pagination

## Available Repositories

### UserRepository

Manages user accounts, authentication, and profile data.

**Key Features:**

- CRUD operations with soft delete support
- Email and ID lookups
- Failed login attempt tracking
- Account locking mechanism
- Loyalty points management
- User search and filtering
- Registration trend analytics

**Example Usage:**

```typescript
import { userRepository } from "./repositories";

// Create a new user
const user = await userRepository.create({
  email: "user@example.com",
  password: hashedPassword,
  name: "John Doe",
  notificationPrefs: { email: true, sms: false, push: true },
});

// Find user by email
const user = await userRepository.findByEmail("user@example.com");

// Update loyalty points
await userRepository.updateLoyaltyPoints(userId, 100, "add");
```

### BookingRepository

Handles booking lifecycle, history, and analytics.

**Key Features:**

- Booking creation and updates
- Status-based filtering
- Expired booking detection
- User booking history with pagination
- Booking statistics and analytics
- Top movies by booking count
- User preference analysis from booking history
- Bulk status updates

**Example Usage:**

```typescript
import { bookingRepository } from "./repositories";

// Create a booking
const booking = await bookingRepository.create({
  userId,
  showtimeId,
  bookingReference: "BK123456",
  seats: [{ id: "A1", price: 15 }],
  seatCount: 1,
  subtotal: 15,
  tax: 1.5,
  totalAmount: 16.5,
  qrCode: "QR123456",
  expiresAt: new Date(Date.now() + 10 * 60 * 1000),
});

// Find expired bookings
const expiredBookings = await bookingRepository.findExpiredBookings(100);

// Get booking statistics
const stats = await bookingRepository.getBookingStats(startDate, endDate);
```

### MovieRepository

Manages movie catalog with advanced search and recommendation capabilities.

**Key Features:**

- Full CRUD with soft delete
- Advanced search with multiple filters (genre, language, rating, date)
- Sorting by various criteria
- Trending movies tracking
- Genre-based recommendations
- Cast and crew search
- Now showing and upcoming movies
- Rating statistics management
- Bulk trending score updates

**Example Usage:**

```typescript
import { movieRepository } from "./repositories";

// Search movies
const { movies, total } = await movieRepository.search(
  {
    searchText: "action",
    genres: ["Action", "Thriller"],
    minRating: 4.0,
  },
  { sortBy: "rating", sortOrder: "desc" },
  1,
  20
);

// Get trending movies
const trending = await movieRepository.getTrending(10);

// Get recommendations by genres
const recommendations = await movieRepository.getRecommendationsByGenres(
  ["Action", "Sci-Fi"],
  [movieId1, movieId2],
  10
);
```

### TheaterRepository

Manages theaters, screens, and geospatial queries.

**Key Features:**

- Theater CRUD with soft delete
- **Geospatial queries using Haversine formula**
- Nearby theater search with distance calculation
- Screen management (CRUD)
- Theater statistics (occupancy, revenue)
- City and state filtering
- Screen availability checking
- Coordinate validation

**Geospatial Implementation:**
The repository implements the Haversine formula for calculating distances between coordinates:

```typescript
// Find theaters within 10km radius
const nearbyTheaters = await theaterRepository.findNearby(
  40.7128, // latitude
  -74.006, // longitude
  10 // radius in km
);
// Returns theaters sorted by distance with distance field
```

**Example Usage:**

```typescript
import { theaterRepository } from "./repositories";

// Create a theater
const theater = await theaterRepository.create({
  name: "Grand Cinema",
  ownerId,
  address: "123 Main St",
  city: "New York",
  state: "NY",
  postalCode: "10001",
  country: "USA",
  latitude: 40.7128,
  longitude: -74.006,
  timezone: "America/New_York",
  amenities: { parking: true, foodCourt: true },
});

// Find nearby theaters
const nearby = await theaterRepository.findNearby(40.7128, -74.006, 5);

// Create a screen
const screen = await theaterRepository.createScreen({
  theaterId,
  screenNumber: 1,
  screenType: "IMAX",
  capacity: 200,
  seats: [
    /* seat layout */
  ],
});

// Get theater statistics
const stats = await theaterRepository.getTheaterStats(theaterId, startDate, endDate);
```

### PaymentRepository

Handles payments, transactions, promo codes, and gift cards.

**Key Features:**

- Payment CRUD operations
- Transaction management with idempotency
- Payment statistics and analytics
- Promo code validation and usage tracking
- Gift card management
- Failed transaction tracking
- Revenue breakdown by provider and method

**Example Usage:**

```typescript
import { paymentRepository } from "./repositories";

// Create a payment
const payment = await paymentRepository.create({
  bookingId,
  transactionId: "txn_123",
  provider: "STRIPE",
  amount: 50.0,
  currency: "USD",
});

// Create a transaction with idempotency
const transaction = await paymentRepository.createTransaction({
  bookingId,
  transactionId: "txn_123",
  provider: "stripe",
  type: "PAYMENT",
  amount: 50.0,
  status: "COMPLETED",
  idempotencyKey: "idem_123",
});

// Validate promo code
const isValid = await paymentRepository.validatePromoCode("SUMMER2024");

// Get payment statistics
const stats = await paymentRepository.getPaymentStats(startDate, endDate);
```

## Common Patterns

### Pagination

All repositories support pagination with consistent interface:

```typescript
const { items, total } = await repository.findMany(
  filters,
  page, // 1-based page number
  limit // items per page
);
```

### Soft Delete

Entities support soft deletion (User, Movie, Theater):

```typescript
await repository.softDelete(id);
// Entity is marked with deletedAt timestamp
// Queries automatically exclude soft-deleted records
```

### Filtering

Repositories provide flexible filtering:

```typescript
const { users, total } = await userRepository.findMany(
  {
    role: "CUSTOMER",
    isActive: true,
    searchTerm: "john",
  },
  1,
  20
);
```

### Relations

Repositories support including related data:

```typescript
const booking = await bookingRepository.findByIdWithRelations(id);
// Includes user, showtime, movie, theater, payment, etc.
```

## Performance Considerations

### Indexes

The Prisma schema includes indexes on frequently queried fields:

- User: email, role, createdAt
- Movie: title, genres, languages, trendingScore
- Theater: city, latitude/longitude
- Booking: userId, showtimeId, status, expiresAt
- Payment: status, transactionId

### Caching

Repositories are designed to work with the cache layer:

```typescript
// Service layer should implement caching
const cachedMovie = await cacheService.get(`movie:${id}`);
if (cachedMovie) return cachedMovie;

const movie = await movieRepository.findById(id);
await cacheService.set(`movie:${id}`, movie, 3600);
```

### Query Optimization

- Use `select` to fetch only needed fields
- Use pagination to limit result sets
- Use compound indexes for multi-field queries
- Batch operations when possible

## Testing

Each repository should have corresponding unit tests:

```typescript
describe("UserRepository", () => {
  it("should create a user", async () => {
    const user = await userRepository.create({
      email: "test@example.com",
      name: "Test User",
      notificationPrefs: { email: true, sms: false, push: true },
    });
    expect(user.email).toBe("test@example.com");
  });
});
```

## Error Handling

Repositories throw Prisma errors which should be caught by the service layer:

```typescript
try {
  const user = await userRepository.create(data);
} catch (error) {
  if (error.code === "P2002") {
    // Unique constraint violation
    throw new AppError("Email already exists", 409);
  }
  throw error;
}
```

## Requirements Validation

This repository layer satisfies the following requirements:

### Requirement 33.1: Database Optimization and Indexing

✅ Compound indexes on frequently queried fields (userId, showtimeId, status)
✅ Geospatial indexes for theater location queries (latitude, longitude)
✅ Text indexes for movie search functionality (title, genres, languages)
✅ Aggregation pipelines for analytics queries

### Requirement 33.6: Aggregation Pipelines

✅ BookingRepository: getBookingStats, getTopMoviesByBookings
✅ PaymentRepository: getPaymentStats, getTransactionStats
✅ TheaterRepository: getTheaterStats
✅ UserRepository: getRegistrationTrends

## Future Enhancements

- [ ] Add Redis caching at repository level
- [ ] Implement query result streaming for large datasets
- [ ] Add database query logging and monitoring
- [ ] Implement read replicas support
- [ ] Add database sharding support for horizontal scaling
