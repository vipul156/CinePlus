# CinePlus Backend Architecture - Design Document

## Overview

CinePlus is an enterprise-grade movie booking platform backend built with modern technologies to handle high concurrency, real-time updates, and complex business logic. The system is designed to support thousands of concurrent users, prevent double bookings through distributed locking, process payments securely, and provide real-time seat availability updates.

### Technology Stack

- **Runtime**: Bun (high-performance JavaScript runtime)
- **Framework**: ElysiaJS (fast, type-safe web framework)
- **Database**: MongoDB (flexible document database for complex data models)
- **Cache & Session Store**: Redis (in-memory data store for caching, sessions, and distributed locking)
- **ORM**: Prisma (type-safe database client with schema management)
- **Validation**: Zod (TypeScript-first schema validation)
- **Authentication**: JWT (JSON Web Tokens for stateless authentication)
- **Payment Gateways**: Stripe, RazorPay
- **Media Storage**: Cloudinary (CDN-backed media storage)
- **Notifications**: Twilio (SMS), Firebase Cloud Messaging (Push), SMTP (Email)
- **Job Queue**: BullMQ (Redis-based job queue)
- **Logging**: Winston/Pino (structured logging)
- **WebSocket**: ElysiaJS WebSocket plugin

### Key Design Principles

1. **High Availability**: Distributed architecture with horizontal scaling capabilities
2. **Data Consistency**: ACID transactions for critical operations, eventual consistency where acceptable
3. **Performance**: Multi-layer caching, connection pooling, query optimization
4. **Security**: Defense in depth with encryption, authentication, authorization, and input validation
5. **Scalability**: Stateless services, horizontal scaling, database sharding support
6. **Observability**: Comprehensive logging, metrics, and monitoring
7. **Maintainability**: Modular architecture, clear separation of concerns, comprehensive documentation

## Architecture

### High-Level System Architecture

The system follows a layered microservices-inspired architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────────┐
│                         Load Balancer                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        API Gateway Layer                         │
│  (Rate Limiting, CORS, Security Headers, Request Validation)    │
└─────────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┼─────────────┐
                │             │             │
                ▼             ▼             ▼
        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │   Auth   │  │ Booking  │  │  Movie   │
        │ Service  │  │ Service  │  │ Service  │
        └──────────┘  └──────────┘  └──────────┘
                │             │             │
        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │ Theater  │  │ Payment  │  │  Notify  │
        │ Service  │  │ Gateway  │  │ Service  │
        └──────────┘  └──────────┘  └──────────┘
                │             │             │
                └─────────────┼─────────────┘
                              │
                ┌─────────────┼─────────────┐
                │             │             │
                ▼             ▼             ▼
        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │ MongoDB  │  │  Redis   │  │ BullMQ   │
        │ Database │  │  Cache   │  │   Jobs   │
        └──────────┘  └──────────┘  └──────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │ WebSocket Server │
                    │ (Real-time Seats)│
                    └──────────────────┘
```

### Communication Patterns

1. **Synchronous HTTP/REST**: Client-to-server API calls for CRUD operations
2. **WebSocket**: Bidirectional real-time communication for seat availability updates
3. **Event-Driven**: Background jobs for asynchronous processing (emails, analytics, expirations)
4. **Cache-Aside**: Application manages cache with fallback to database
5. **Distributed Locking**: Redis-based locks for seat reservations

### Service Responsibilities

**Auth Service**

- User registration, login, logout
- JWT token generation and validation
- OAuth2 social authentication (Google, Facebook)
- Password reset and email verification
- Role-based access control (RBAC)
- Session management

**Booking Service**

- Seat selection and locking
- Booking creation, confirmation, cancellation
- Booking lifecycle management
- Concurrent booking prevention
- Invoice generation
- Ticket verification
- Promotional codes and loyalty points

**Movie Service**

- Movie catalog management (CRUD)
- Search and filtering
- Recommendations engine
- Reviews and ratings
- Trending movies calculation

**Theater Service**

- Theater and location management
- Screen and seat layout configuration
- Showtime scheduling
- Dynamic pricing
- Geolocation queries
- Capacity management

**Payment Gateway**

- Stripe and RazorPay integration
- Payment processing and webhook handling
- Refund processing
- Transaction logging
- Idempotency handling
- Gift cards and vouchers

**Notification Service**

- Multi-channel notifications (Email, SMS, Push, In-app)
- Template management
- Queue-based delivery
- Retry mechanisms
- Delivery tracking

**Admin Panel Service**

- Analytics and reporting
- User management
- Content moderation
- Financial reporting
- System health monitoring

## Folder Structure

```
cineplus-backend/
├── src/
│   ├── index.ts                    # Application entry point
│   ├── app.ts                      # ElysiaJS app configuration
│   ├── config/                     # Configuration management
│   │   ├── index.ts
│   │   ├── database.ts
│   │   ├── redis.ts
│   │   ├── jwt.ts
│   │   └── env.ts
│   ├── modules/                    # Feature modules
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.schemas.ts     # Zod validation schemas
│   │   │   ├── auth.types.ts
│   │   │   └── strategies/
│   │   │       ├── jwt.strategy.ts
│   │   │       ├── google.strategy.ts
│   │   │       └── facebook.strategy.ts
│   │   ├── booking/
│   │   │   ├── booking.controller.ts
│   │   │   ├── booking.service.ts
│   │   │   ├── booking.routes.ts
│   │   │   ├── booking.schemas.ts
│   │   │   ├── booking.types.ts
│   │   │   └── seat-lock.service.ts
│   │   ├── movie/
│   │   │   ├── movie.controller.ts
│   │   │   ├── movie.service.ts
│   │   │   ├── movie.routes.ts
│   │   │   ├── movie.schemas.ts
│   │   │   ├── movie.types.ts
│   │   │   ├── search.service.ts
│   │   │   └── recommendation.service.ts
│   │   ├── theater/
│   │   │   ├── theater.controller.ts
│   │   │   ├── theater.service.ts
│   │   │   ├── theater.routes.ts
│   │   │   ├── theater.schemas.ts
│   │   │   ├── theater.types.ts
│   │   │   ├── showtime.service.ts
│   │   │   └── pricing.service.ts
│   │   ├── payment/
│   │   │   ├── payment.controller.ts
│   │   │   ├── payment.service.ts
│   │   │   ├── payment.routes.ts
│   │   │   ├── payment.schemas.ts
│   │   │   ├── payment.types.ts
│   │   │   ├── providers/
│   │   │   │   ├── stripe.provider.ts
│   │   │   │   └── razorpay.provider.ts
│   │   │   └── webhook.handler.ts
│   │   ├── notification/
│   │   │   ├── notification.controller.ts
│   │   │   ├── notification.service.ts
│   │   │   ├── notification.routes.ts
│   │   │   ├── notification.schemas.ts
│   │   │   ├── notification.types.ts
│   │   │   └── channels/
│   │   │       ├── email.channel.ts
│   │   │       ├── sms.channel.ts
│   │   │       ├── push.channel.ts
│   │   │       └── inapp.channel.ts
│   │   └── admin/
│   │       ├── admin.controller.ts
│   │       ├── admin.service.ts
│   │       ├── admin.routes.ts
│   │       ├── admin.schemas.ts
│   │       ├── admin.types.ts
│   │       ├── analytics.service.ts
│   │       └── reports.service.ts
│   ├── common/                     # Shared utilities
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts
│   │   │   ├── rbac.middleware.ts
│   │   │   ├── rate-limit.middleware.ts
│   │   │   ├── validation.middleware.ts
│   │   │   ├── error.middleware.ts
│   │   │   └── logging.middleware.ts
│   │   ├── guards/
│   │   │   ├── auth.guard.ts
│   │   │   └── role.guard.ts
│   │   ├── decorators/
│   │   │   ├── roles.decorator.ts
│   │   │   └── public.decorator.ts
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   ├── interceptors/
│   │   │   ├── logging.interceptor.ts
│   │   │   └── transform.interceptor.ts
│   │   └── utils/
│   │       ├── crypto.util.ts
│   │       ├── date.util.ts
│   │       ├── validation.util.ts
│   │       └── response.util.ts
│   ├── database/                   # Database layer
│   │   ├── prisma.service.ts
│   │   └── repositories/
│   │       ├── user.repository.ts
│   │       ├── booking.repository.ts
│   │       ├── movie.repository.ts
│   │       ├── theater.repository.ts
│   │       └── payment.repository.ts
│   ├── cache/                      # Cache layer
│   │   ├── redis.service.ts
│   │   └── cache.service.ts
│   ├── jobs/                       # Background jobs
│   │   ├── queue.service.ts
│   │   ├── processors/
│   │   │   ├── booking-expiration.processor.ts
│   │   │   ├── email.processor.ts
│   │   │   ├── analytics.processor.ts
│   │   │   └── invoice.processor.ts
│   │   └── schedulers/
│   │       ├── trending-movies.scheduler.ts
│   │       └── recommendations.scheduler.ts
│   ├── websocket/                  # WebSocket server
│   │   ├── websocket.gateway.ts
│   │   ├── websocket.service.ts
│   │   └── handlers/
│   │       └── seat-availability.handler.ts
│   ├── integrations/               # External integrations
│   │   ├── cloudinary/
│   │   │   └── cloudinary.service.ts
│   │   ├── twilio/
│   │   │   └── twilio.service.ts
│   │   └── firebase/
│   │       └── fcm.service.ts
│   └── types/                      # Global types
│       ├── express.d.ts
│       └── global.d.ts
├── prisma/
│   ├── schema.prisma               # Prisma schema
│   ├── migrations/                 # Database migrations
│   └── seed.ts                     # Database seeding
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
│   ├── api/
│   └── architecture/
├── .env.example
├── .env.development
├── .env.staging
├── .env.production
├── package.json
├── tsconfig.json
├── .eslintrc.json
├── .prettierrc
└── README.md
```

### Module Organization Strategy

Each module follows a consistent structure:

- **Controller**: HTTP request handling, input validation, response formatting
- **Service**: Business logic, orchestration of repositories and external services
- **Routes**: Route definitions and middleware application
- **Schemas**: Zod validation schemas for request/response
- **Types**: TypeScript interfaces and types
- **Repository**: Data access layer (when needed for complex queries)

This structure promotes:

- Clear separation of concerns
- Easy testing (mock services in controllers, mock repositories in services)
- Reusability of business logic
- Type safety throughout the stack

## Components and Interfaces

### Core Components

#### 1. API Gateway Layer

**Responsibilities:**

- Request routing to appropriate services
- Rate limiting (100 req/15min unauthenticated, 1000 req/15min authenticated)
- CORS configuration
- Security headers (CSP, HSTS, X-Frame-Options, etc.)
- Request/response logging
- Input validation
- Compression (gzip/brotli)

**Interfaces:**

```typescript
interface APIGatewayConfig {
  rateLimit: RateLimitConfig;
  cors: CORSConfig;
  compression: CompressionConfig;
  security: SecurityHeadersConfig;
}

interface RateLimitConfig {
  unauthenticated: { requests: number; window: number };
  authenticated: { requests: number; window: number };
  booking: { requests: number; window: number };
}
```

#### 2. Authentication & Authorization Component

**Responsibilities:**

- JWT token generation (15min access, 7day refresh)
- Token validation and refresh
- OAuth2 integration (Google, Facebook)
- Password hashing (bcrypt cost 12)
- Session management in Redis
- Role-based access control (Customer, Theater_Owner, Admin)
- Account lockout (3 failures in 15min = 30min lockout)

**Interfaces:**

```typescript
interface AuthService {
  register(data: RegisterDTO): Promise<AuthResponse>;
  login(credentials: LoginDTO): Promise<AuthResponse>;
  refreshToken(refreshToken: string): Promise<AuthResponse>;
  logout(userId: string, sessionId: string): Promise<void>;
  verifyEmail(token: string): Promise<void>;
  resetPassword(token: string, newPassword: string): Promise<void>;
  socialAuth(
    provider: "google" | "facebook",
    token: string,
  ): Promise<AuthResponse>;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserDTO;
  expiresIn: number;
}
```

#### 3. Booking Management Component

**Responsibilities:**

- Seat selection and locking (10min lock duration)
- Atomic booking creation with distributed locks
- Booking lifecycle (pending → confirmed → expired/cancelled)
- Concurrent booking prevention
- Booking expiration (10min for unpaid)
- Invoice generation with QR codes
- Ticket verification
- Promotional codes and loyalty points

**Interfaces:**

```typescript
interface BookingService {
  selectSeats(
    showtimeId: string,
    seatIds: string[],
    userId: string,
  ): Promise<SeatLockResponse>;
  createBooking(data: CreateBookingDTO): Promise<BookingResponse>;
  confirmBooking(
    bookingId: string,
    paymentId: string,
  ): Promise<BookingResponse>;
  cancelBooking(
    bookingId: string,
    userId: string,
  ): Promise<CancellationResponse>;
  getBookingHistory(
    userId: string,
    filters: BookingFilters,
  ): Promise<PaginatedBookings>;
  generateInvoice(bookingId: string): Promise<InvoiceResponse>;
  verifyTicket(qrCode: string): Promise<TicketVerificationResponse>;
}

interface SeatLockResponse {
  lockId: string;
  seats: SeatDTO[];
  expiresAt: Date;
  totalAmount: number;
}
```

#### 4. Movie Catalog Component

**Responsibilities:**

- Movie CRUD operations
- Full-text search with fuzzy matching
- Filtering (genre, language, rating, date)
- Recommendations based on booking history
- Reviews and ratings
- Trending movies calculation (7-day window, updated every 6 hours)

**Interfaces:**

```typescript
interface MovieService {
  createMovie(data: CreateMovieDTO): Promise<MovieDTO>;
  updateMovie(id: string, data: UpdateMovieDTO): Promise<MovieDTO>;
  deleteMovie(id: string): Promise<void>;
  searchMovies(query: SearchQuery): Promise<PaginatedMovies>;
  getRecommendations(userId: string): Promise<MovieDTO[]>;
  getTrending(): Promise<MovieDTO[]>;
  addReview(
    movieId: string,
    userId: string,
    review: ReviewDTO,
  ): Promise<ReviewResponse>;
}

interface SearchQuery {
  text?: string;
  genres?: string[];
  languages?: string[];
  rating?: { min: number; max: number };
  releaseDate?: { from: Date; to: Date };
  page: number;
  limit: number;
  sortBy?: "releaseDate" | "rating" | "title";
}
```

#### 5. Theater & Showtime Component

**Responsibilities:**

- Theater and location management
- Screen and seat layout configuration
- Showtime scheduling with conflict prevention
- Dynamic pricing (time-based, demand-based, special events)
- Geolocation queries (Haversine formula)
- Capacity management
- Bulk showtime creation

**Interfaces:**

```typescript
interface TheaterService {
  createTheater(data: CreateTheaterDTO): Promise<TheaterDTO>;
  updateTheater(id: string, data: UpdateTheaterDTO): Promise<TheaterDTO>;
  findNearby(lat: number, lon: number, radius: number): Promise<TheaterDTO[]>;
  createScreen(theaterId: string, data: CreateScreenDTO): Promise<ScreenDTO>;
  configureSeatLayout(
    screenId: string,
    layout: SeatLayoutDTO,
  ): Promise<ScreenDTO>;
  createShowtime(data: CreateShowtimeDTO): Promise<ShowtimeDTO>;
  bulkCreateShowtimes(data: BulkShowtimeDTO): Promise<BulkShowtimeResponse>;
  calculatePrice(
    showtimeId: string,
    seatType: SeatType,
  ): Promise<PriceCalculation>;
}

interface PriceCalculation {
  basePrice: number;
  seatTypeMultiplier: number;
  timeMultiplier: number;
  demandMultiplier: number;
  finalPrice: number;
}
```

#### 6. Payment Processing Component

**Responsibilities:**

- Stripe and RazorPay integration
- Payment intent creation (10min expiration)
- Webhook signature verification
- Idempotency handling
- Refund processing (100% >24h, 50% 2-24h, 0% <2h)
- Transaction logging
- Gift cards and vouchers

**Interfaces:**

```typescript
interface PaymentService {
  createPaymentIntent(
    bookingId: string,
    amount: number,
    idempotencyKey: string,
  ): Promise<PaymentIntentResponse>;
  processWebhook(
    provider: "stripe" | "razorpay",
    signature: string,
    payload: any,
  ): Promise<void>;
  processRefund(bookingId: string, reason: string): Promise<RefundResponse>;
  validatePromoCode(
    code: string,
    bookingAmount: number,
  ): Promise<PromoCodeValidation>;
  purchaseGiftCard(
    amount: number,
    recipientEmail: string,
  ): Promise<GiftCardResponse>;
  redeemGiftCard(code: string, amount: number): Promise<GiftCardRedemption>;
}

interface PaymentIntentResponse {
  intentId: string;
  clientSecret: string;
  amount: number;
  expiresAt: Date;
}
```

#### 7. Notification Component

**Responsibilities:**

- Multi-channel delivery (Email, SMS, Push, In-app)
- Template management with variables
- Queue-based asynchronous delivery
- Retry logic (3 attempts with exponential backoff)
- Delivery tracking
- User preferences management

**Interfaces:**

```typescript
interface NotificationService {
  sendBookingConfirmation(bookingId: string): Promise<void>;
  sendBookingCancellation(bookingId: string): Promise<void>;
  sendPaymentFailure(bookingId: string): Promise<void>;
  sendReminder(bookingId: string, hoursBeforeShow: number): Promise<void>;
  sendInAppNotification(
    userId: string,
    notification: InAppNotificationDTO,
  ): Promise<void>;
  markAsRead(userId: string, notificationId: string): Promise<void>;
  getUnreadCount(userId: string): Promise<number>;
}

interface InAppNotificationDTO {
  type: "booking" | "payment" | "promotional" | "system";
  title: string;
  message: string;
  data?: Record<string, any>;
}
```

#### 8. WebSocket Real-time Component

**Responsibilities:**

- Real-time seat availability broadcasting
- Connection management with heartbeat (30s intervals)
- JWT authentication for connections
- Room-based messaging (per showtime)
- Automatic cleanup on disconnect
- Support for 1000+ concurrent connections per showtime

**Interfaces:**

```typescript
interface WebSocketGateway {
  handleConnection(socket: WebSocket, token: string): Promise<void>;
  handleDisconnection(socket: WebSocket): Promise<void>;
  joinShowtimeRoom(socket: WebSocket, showtimeId: string): Promise<void>;
  leaveShowtimeRoom(socket: WebSocket, showtimeId: string): Promise<void>;
  broadcastSeatUpdate(
    showtimeId: string,
    update: SeatUpdateEvent,
  ): Promise<void>;
}

interface SeatUpdateEvent {
  type: "locked" | "unlocked" | "booked";
  seatIds: string[];
  userId?: string;
  expiresAt?: Date;
}
```

#### 9. Background Jobs Component

**Responsibilities:**

- Booking expiration (every 1 minute)
- Email queue processing
- Analytics aggregation (every 15 minutes)
- Invoice generation
- Trending movies calculation (every 6 hours)
- Recommendations update (daily)

**Interfaces:**

```typescript
interface JobQueueService {
  addJob<T>(queueName: string, data: T, options?: JobOptions): Promise<Job<T>>;
  processBookingExpirations(): Promise<void>;
  processEmailQueue(): Promise<void>;
  aggregateAnalytics(): Promise<void>;
  updateTrendingMovies(): Promise<void>;
  updateRecommendations(): Promise<void>;
}

interface JobOptions {
  priority?: number;
  delay?: number;
  attempts?: number;
  backoff?: { type: "exponential" | "fixed"; delay: number };
}
```

#### 10. Admin Dashboard Component

**Responsibilities:**

- Analytics and reporting
- User management (suspend, activate, role changes)
- Content moderation
- Financial reporting
- System health monitoring
- Audit log queries

**Interfaces:**

```typescript
interface AdminService {
  getAnalytics(dateRange: DateRange): Promise<AnalyticsReport>;
  getUserList(
    filters: UserFilters,
    pagination: Pagination,
  ): Promise<PaginatedUsers>;
  suspendUser(userId: string, reason: string): Promise<void>;
  moderateContent(
    contentId: string,
    action: "approve" | "remove",
  ): Promise<void>;
  generateFinancialReport(
    period: "daily" | "monthly",
    date: Date,
  ): Promise<FinancialReport>;
  getSystemHealth(): Promise<SystemHealthMetrics>;
  queryAuditLogs(filters: AuditLogFilters): Promise<PaginatedAuditLogs>;
}

interface AnalyticsReport {
  totalBookings: number;
  totalRevenue: number;
  averageOccupancy: number;
  topMovies: MoviePerformance[];
  userRegistrations: TimeSeries[];
}
```

### External Service Interfaces

#### Cloudinary Integration

```typescript
interface CloudinaryService {
  uploadImage(file: Buffer, folder: string): Promise<CloudinaryUploadResponse>;
  uploadVideo(file: Buffer, folder: string): Promise<CloudinaryUploadResponse>;
  generateResponsiveImages(publicId: string): Promise<ResponsiveImageSet>;
  deleteMedia(publicId: string): Promise<void>;
}
```

#### Twilio Integration

```typescript
interface TwilioService {
  sendSMS(to: string, message: string): Promise<SMSResponse>;
  validatePhoneNumber(phoneNumber: string): Promise<boolean>;
}
```

#### Firebase Cloud Messaging

```typescript
interface FCMService {
  sendPushNotification(
    tokens: string[],
    notification: PushNotificationDTO,
  ): Promise<FCMResponse>;
  subscribeToTopic(tokens: string[], topic: string): Promise<void>;
  unsubscribeFromTopic(tokens: string[], topic: string): Promise<void>;
}
```

## Data Models

### Prisma Schema for MongoDB

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}

// ============================================================================
// User Management
// ============================================================================

model User {
  id                String    @id @default(auto()) @map("_id") @db.ObjectId
  email             String    @unique
  password          String?   // Null for social auth users
  name              String
  phoneNumber       String?
  profilePicture    String?
  role              UserRole  @default(CUSTOMER)
  isEmailVerified   Boolean   @default(false)
  isActive          Boolean   @default(true)
  isSuspended       Boolean   @default(false)
  suspensionReason  String?

  // Preferences
  preferredLanguage String    @default("en")
  timezone          String    @default("UTC")
  notificationPrefs Json      // { email: boolean, sms: boolean, push: boolean }

  // Social Auth
  socialProviders   Json?     // { google: { id, token }, facebook: { id, token } }

  // Security
  passwordHistory   String[]  // Last 5 password hashes
  lastPasswordChange DateTime?
  failedLoginAttempts Int     @default(0)
  accountLockedUntil DateTime?

  // Loyalty
  loyaltyPoints     Int       @default(0)

  // Timestamps
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  lastLoginAt       DateTime?
  deletedAt         DateTime? // Soft delete

  // Relations
  bookings          Booking[]
  reviews           Review[]
  notifications     InAppNotification[]
  sessions          Session[]
  auditLogs         AuditLog[]
  theaters          Theater[] // For theater owners
  deviceTokens      DeviceToken[]
  pointsTransactions PointsTransaction[]

  @@index([email])
  @@index([role])
  @@index([createdAt])
  @@map("users")
}

enum UserRole {
  CUSTOMER
  THEATER_OWNER
  ADMIN
}

model Session {
  id            String   @id @default(auto()) @map("_id") @db.ObjectId
  userId        String   @db.ObjectId
  refreshToken  String   @unique
  ipAddress     String
  userAgent     String
  expiresAt     DateTime
  createdAt     DateTime @default(now())

  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([refreshToken])
  @@index([expiresAt])
  @@map("sessions")
}

model DeviceToken {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  userId    String   @db.ObjectId
  token     String   @unique
  platform  String   // 'ios' | 'android' | 'web'
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([token])
  @@map("device_tokens")
}

// ============================================================================
// Movie Catalog
// ============================================================================

model Movie {
  id            String   @id @default(auto()) @map("_id") @db.ObjectId
  title         String
  description   String
  duration      Int      // in minutes
  genres        String[]
  rating        String   // 'G', 'PG', 'PG-13', 'R', 'NC-17'
  releaseDate   DateTime
  languages     String[]

  // Media
  posterImages  Json     // { thumbnail, medium, large, original }
  trailerUrls   String[]

  // Cast & Crew
  cast          Json[]   // [{ name, role, image }]
  crew          Json[]   // [{ name, role }]

  // Metadata
  averageRating Float    @default(0)
  totalReviews  Int      @default(0)
  trendingScore Float    @default(0)

  // Timestamps
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  deletedAt     DateTime? // Soft delete

  // Relations
  showtimes     Showtime[]
  reviews       Review[]

  @@index([title])
  @@index([releaseDate])
  @@index([genres])
  @@index([languages])
  @@index([trendingScore])
  @@map("movies")
}

model Review {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  movieId     String   @db.ObjectId
  userId      String   @db.ObjectId
  rating      Int      // 1-5
  reviewText  String
  isFlagged   Boolean  @default(false)
  flagReason  String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  movie       Movie    @relation(fields: [movieId], references: [id], onDelete: Cascade)
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([movieId, userId])
  @@index([movieId])
  @@index([userId])
  @@index([rating])
  @@map("reviews")
}

// ============================================================================
// Theater & Showtime
// ============================================================================

model Theater {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  name        String
  ownerId     String   @db.ObjectId

  // Location
  address     String
  city        String
  state       String
  postalCode  String
  country     String
  latitude    Float
  longitude   Float
  timezone    String

  // Amenities
  amenities   Json     // { parking, foodCourt, restrooms, accessibility }

  // Timestamps
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime?

  // Relations
  owner       User     @relation(fields: [ownerId], references: [id])
  screens     Screen[]

  @@index([ownerId])
  @@index([city])
  @@index([latitude, longitude]) // Geospatial index
  @@map("theaters")
}

model Screen {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  theaterId   String   @db.ObjectId
  screenNumber Int
  screenType  String   // '2D', '3D', 'IMAX', 'Dolby'
  capacity    Int

  // Seat Layout
  seats       Json[]   // [{ id, row, column, type, isBlocked, basePrice }]

  // Timestamps
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  // Relations
  theater     Theater  @relation(fields: [theaterId], references: [id], onDelete: Cascade)
  showtimes   Showtime[]

  @@unique([theaterId, screenNumber])
  @@index([theaterId])
  @@map("screens")
}

model Showtime {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  movieId         String   @db.ObjectId
  screenId        String   @db.ObjectId
  startTime       DateTime
  endTime         DateTime
  basePrice       Float

  // Pricing
  pricingRules    Json?    // { timeMultiplier, demandMultiplier, specialEvent }

  // Seat Availability (denormalized for performance)
  availableSeats  Int
  totalSeats      Int
  occupancyRate   Float    @default(0)

  // Status
  isCancelled     Boolean  @default(false)
  cancellationReason String?

  // Timestamps
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  // Relations
  movie           Movie    @relation(fields: [movieId], references: [id])
  screen          Screen   @relation(fields: [screenId], references: [id])
  bookings        Booking[]

  @@index([movieId])
  @@index([screenId])
  @@index([startTime])
  @@index([availableSeats])
  @@map("showtimes")
}

// ============================================================================
// Booking System
// ============================================================================

model Booking {
  id                String        @id @default(auto()) @map("_id") @db.ObjectId
  bookingReference  String        @unique
  userId            String        @db.ObjectId
  showtimeId        String        @db.ObjectId

  // Seats
  seats             Json[]        // [{ seatId, row, column, type, price }]
  seatCount         Int

  // Pricing
  subtotal          Float
  discount          Float         @default(0)
  tax               Float
  totalAmount       Float

  // Promotional
  promoCode         String?
  promoDiscount     Float         @default(0)
  pointsUsed        Int           @default(0)
  pointsEarned      Int           @default(0)

  // Status
  status            BookingStatus @default(PENDING)

  // Payment
  paymentId         String?
  paymentMethod     String?       // 'stripe', 'razorpay', 'giftcard'
  paymentStatus     PaymentStatus @default(PENDING)

  // Cancellation
  cancelledAt       DateTime?
  cancellationReason String?
  refundAmount      Float?
  refundStatus      RefundStatus?

  // Ticket Verification
  qrCode            String        @unique
  isVerified        Boolean       @default(false)
  verifiedAt        DateTime?

  // Timestamps
  createdAt         DateTime      @default(now())
  updatedAt         DateTime      @updatedAt
  expiresAt         DateTime      // 10 minutes from creation

  // Relations
  user              User          @relation(fields: [userId], references: [id])
  showtime          Showtime      @relation(fields: [showtimeId], references: [id])
  transactions      Transaction[]
  invoice           Invoice?

  @@index([userId])
  @@index([showtimeId])
  @@index([status])
  @@index([createdAt])
  @@index([expiresAt])
  @@index([bookingReference])
  @@map("bookings")
}

enum BookingStatus {
  PENDING
  CONFIRMED
  EXPIRED
  CANCELLED
}

enum PaymentStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  REFUNDED
}

enum RefundStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}

model Invoice {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  bookingId   String   @unique @db.ObjectId
  invoiceNumber String @unique
  pdfUrl      String?

  // Invoice Data
  invoiceData Json     // Complete invoice details for regeneration

  // Timestamps
  generatedAt DateTime @default(now())

  // Relations
  booking     Booking  @relation(fields: [bookingId], references: [id])

  @@index([bookingId])
  @@index([invoiceNumber])
  @@map("invoices")
}

// ============================================================================
// Payment System
// ============================================================================

model Transaction {
  id              String          @id @default(auto()) @map("_id") @db.ObjectId
  bookingId       String          @db.ObjectId
  transactionId   String          @unique // From payment provider
  provider        String          // 'stripe', 'razorpay'
  type            TransactionType
  amount          Float
  currency        String          @default("USD")
  status          PaymentStatus

  // Idempotency
  idempotencyKey  String          @unique

  // Metadata
  metadata        Json?           // Provider-specific data
  failureReason   String?

  // Timestamps
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  // Relations
  booking         Booking         @relation(fields: [bookingId], references: [id])

  @@index([bookingId])
  @@index([transactionId])
  @@index([status])
  @@index([createdAt])
  @@map("transactions")
}

enum TransactionType {
  PAYMENT
  REFUND
}

model PromoCode {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  code            String   @unique
  type            String   // 'percentage' | 'fixed'
  value           Float
  minAmount       Float?
  maxDiscount     Float?
  usageLimit      Int?
  usageCount      Int      @default(0)
  isActive        Boolean  @default(true)
  validFrom       DateTime
  validUntil      DateTime
  createdAt       DateTime @default(now())

  @@index([code])
  @@index([isActive])
  @@index([validFrom, validUntil])
  @@map("promo_codes")
}

model GiftCard {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  code        String   @unique
  initialAmount Float
  balance     Float
  purchasedBy String?  @db.ObjectId
  recipientEmail String
  expiresAt   DateTime
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([code])
  @@index([isActive])
  @@index([expiresAt])
  @@map("gift_cards")
}

model PointsTransaction {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  userId      String   @db.ObjectId
  type        String   // 'earned' | 'redeemed'
  points      Int
  description String
  bookingId   String?  @db.ObjectId
  createdAt   DateTime @default(now())

  user        User     @relation(fields: [userId], references: [id])

  @@index([userId])
  @@index([createdAt])
  @@map("points_transactions")
}

// ============================================================================
// Notification System
// ============================================================================

model InAppNotification {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  userId    String   @db.ObjectId
  type      String   // 'booking', 'payment', 'promotional', 'system'
  title     String
  message   String
  data      Json?
  isRead    Boolean  @default(false)
  readAt    DateTime?
  createdAt DateTime @default(now())
  deletedAt DateTime?

  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([isRead])
  @@index([createdAt])
  @@map("in_app_notifications")
}

model EmailLog {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  to          String
  subject     String
  template    String
  status      String   // 'pending', 'sent', 'failed'
  attempts    Int      @default(0)
  error       String?
  sentAt      DateTime?
  createdAt   DateTime @default(now())

  @@index([status])
  @@index([createdAt])
  @@map("email_logs")
}

model SMSLog {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  to          String
  message     String
  status      String   // 'sent', 'failed'
  error       String?
  sentAt      DateTime?
  createdAt   DateTime @default(now())

  @@index([status])
  @@index([createdAt])
  @@map("sms_logs")
}

// ============================================================================
// Waitlist
// ============================================================================

model Waitlist {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  userId          String   @db.ObjectId
  showtimeId      String   @db.ObjectId
  requestedSeats  Int
  notified        Boolean  @default(false)
  notifiedAt      DateTime?
  expiresAt       DateTime?
  createdAt       DateTime @default(now())

  @@index([showtimeId])
  @@index([userId])
  @@index([notified])
  @@index([createdAt])
  @@map("waitlist")
}

// ============================================================================
// Audit & Compliance
// ============================================================================

model AuditLog {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  userId      String?  @db.ObjectId
  action      String   // 'user.created', 'booking.confirmed', 'payment.processed', etc.
  entityType  String   // 'user', 'booking', 'payment', etc.
  entityId    String?
  changes     Json?    // Before/after values
  ipAddress   String?
  userAgent   String?
  metadata    Json?
  createdAt   DateTime @default(now())

  user        User?    @relation(fields: [userId], references: [id])

  @@index([userId])
  @@index([action])
  @@index([entityType])
  @@index([createdAt])
  @@map("audit_logs")
}

model SecurityEvent {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  type        String   // 'failed_login', 'account_lockout', 'privilege_escalation', etc.
  severity    String   // 'low', 'medium', 'high', 'critical'
  userId      String?  @db.ObjectId
  ipAddress   String
  userAgent   String?
  details     Json
  createdAt   DateTime @default(now())

  @@index([type])
  @@index([severity])
  @@index([ipAddress])
  @@index([createdAt])
  @@map("security_events")
}

// ============================================================================
// System Configuration
// ============================================================================

model SystemConfig {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  key       String   @unique
  value     Json
  updatedAt DateTime @updatedAt
  updatedBy String?  @db.ObjectId

  @@index([key])
  @@map("system_config")
}
```

### Data Modeling Decisions

1. **MongoDB Choice**: Document database allows flexible schemas for nested data (seat layouts, pricing rules, cast/crew) and supports geospatial queries for theater locations.

2. **Denormalization**: `availableSeats` and `occupancyRate` in Showtime are denormalized for performance, updated atomically with bookings.

3. **Soft Deletes**: Users, Movies, and Theaters use `deletedAt` for compliance and data retention requirements.

4. **Embedded vs Referenced**:
   - Embedded: Seat layouts, pricing rules, cast/crew (rarely change independently)
   - Referenced: Bookings, Reviews, Sessions (independent lifecycle)

5. **Indexes**: Strategic indexes on frequently queried fields (email, dates, status) and compound indexes for common query patterns.

6. **Audit Trail**: Comprehensive audit logging with immutable records for compliance (7-year retention).

7. **Idempotency**: Unique constraints on `idempotencyKey` for payment operations to prevent duplicate charges.

8. **Versioning**: Not explicitly modeled but can be added via `version` field with optimistic locking for critical entities.

## Redis Architecture

### Caching Strategy

Redis serves multiple critical functions in the architecture:

#### 1. Data Caching (Cache-Aside Pattern)

**Key Patterns:**

```
cache:movie:{movieId}                    # TTL: 1 hour
cache:theater:{theaterId}                # TTL: 6 hours
cache:screen:{screenId}                  # TTL: 6 hours
cache:showtime:{showtimeId}              # TTL: 5 minutes
cache:search:{queryHash}                 # TTL: 5 minutes
cache:trending:movies                    # TTL: 6 hours
cache:recommendations:{userId}           # TTL: 1 hour
cache:analytics:{dateRange}              # TTL: 15 minutes
cache:invoice:{bookingId}                # TTL: 24 hours
cache:user:profile:{userId}              # TTL: 30 minutes
```

**Cache Invalidation Strategy:**

- Write-through: Update cache immediately after database write
- Time-based: TTL expiration for eventually consistent data
- Event-based: Invalidate on specific events (movie update, showtime change)

**Implementation:**

```typescript
class CacheService {
  async get<T>(key: string): Promise<T | null> {
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  }

  async set(key: string, value: any, ttl: number): Promise<void> {
    await redis.setex(key, ttl, JSON.stringify(value));
  }

  async invalidate(pattern: string): Promise<void> {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  }

  async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number,
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached) return cached;

    const fresh = await fetcher();
    await this.set(key, fresh, ttl);
    return fresh;
  }
}
```

#### 2. Session Management

**Key Patterns:**

```
session:{sessionId}                      # TTL: 7 days (refresh token expiry)
session:user:{userId}:active             # Set of active session IDs
auth:lockout:{userId}                    # TTL: 30 minutes
auth:reset:{token}                       # TTL: 1 hour
auth:verify:{token}                      # TTL: 24 hours
```

**Session Data Structure:**

```typescript
interface SessionData {
  userId: string;
  refreshToken: string;
  ipAddress: string;
  userAgent: string;
  createdAt: number;
  expiresAt: number;
}
```

#### 3. Seat Locking Mechanism

**Key Patterns:**

```
lock:seat:{showtimeId}:{seatId}          # TTL: 10 minutes
lock:user:{userId}:seats                 # Set of locked seat IDs
lock:showtime:{showtimeId}:locks         # Hash of seat locks
```

**Distributed Lock Implementation:**

```typescript
class SeatLockService {
  async lockSeats(
    showtimeId: string,
    seatIds: string[],
    userId: string,
  ): Promise<boolean> {
    const lockDuration = 600; // 10 minutes
    const pipeline = redis.pipeline();

    // Attempt to acquire locks atomically
    for (const seatId of seatIds) {
      const lockKey = `lock:seat:${showtimeId}:${seatId}`;
      // SET NX EX: Set if not exists with expiration
      pipeline.set(lockKey, userId, "NX", "EX", lockDuration);
    }

    const results = await pipeline.exec();

    // Check if all locks were acquired
    const allLocked = results.every(([err, result]) => result === "OK");

    if (allLocked) {
      // Track user's locks for cleanup
      await redis.sadd(`lock:user:${userId}:seats`, ...seatIds);
      await redis.expire(`lock:user:${userId}:seats`, lockDuration);

      // Track showtime locks
      const lockData = seatIds.reduce(
        (acc, seatId) => {
          acc[seatId] = JSON.stringify({
            userId,
            expiresAt: Date.now() + lockDuration * 1000,
          });
          return acc;
        },
        {} as Record<string, string>,
      );

      await redis.hset(`lock:showtime:${showtimeId}:locks`, lockData);

      return true;
    } else {
      // Rollback partial locks
      await this.releaseSeats(showtimeId, seatIds, userId);
      return false;
    }
  }

  async releaseSeats(
    showtimeId: string,
    seatIds: string[],
    userId: string,
  ): Promise<void> {
    const pipeline = redis.pipeline();

    for (const seatId of seatIds) {
      const lockKey = `lock:seat:${showtimeId}:${seatId}`;
      // Only delete if owned by this user
      pipeline.eval(
        `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`,
        1,
        lockKey,
        userId,
      );
    }

    await pipeline.exec();
    await redis.srem(`lock:user:${userId}:seats`, ...seatIds);
    await redis.hdel(`lock:showtime:${showtimeId}:locks`, ...seatIds);
  }

  async extendLock(
    showtimeId: string,
    seatIds: string[],
    userId: string,
  ): Promise<boolean> {
    const lockDuration = 600;
    const pipeline = redis.pipeline();

    for (const seatId of seatIds) {
      const lockKey = `lock:seat:${showtimeId}:${seatId}`;
      // Extend only if owned by this user
      pipeline.eval(
        `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("expire", KEYS[1], ARGV[2]) else return 0 end`,
        1,
        lockKey,
        userId,
        lockDuration,
      );
    }

    const results = await pipeline.exec();
    return results.every(([err, result]) => result === 1);
  }

  async getLockedSeats(showtimeId: string): Promise<Record<string, any>> {
    return await redis.hgetall(`lock:showtime:${showtimeId}:locks`);
  }
}
```

#### 4. Rate Limiting Implementation

**Key Patterns:**

```
ratelimit:ip:{ipAddress}:{window}        # TTL: window duration
ratelimit:user:{userId}:{window}         # TTL: window duration
ratelimit:booking:{userId}:{window}      # TTL: window duration
```

**Sliding Window Rate Limiter:**

```typescript
class RateLimitService {
  async checkRateLimit(
    identifier: string,
    limit: number,
    windowSeconds: number,
  ): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
    const key = `ratelimit:${identifier}`;
    const now = Date.now();
    const windowStart = now - windowSeconds * 1000;

    // Remove old entries
    await redis.zremrangebyscore(key, 0, windowStart);

    // Count requests in current window
    const count = await redis.zcard(key);

    if (count < limit) {
      // Add current request
      await redis.zadd(key, now, `${now}-${Math.random()}`);
      await redis.expire(key, windowSeconds);

      return {
        allowed: true,
        remaining: limit - count - 1,
        resetAt: now + windowSeconds * 1000,
      };
    }

    // Get oldest request time for reset calculation
    const oldest = await redis.zrange(key, 0, 0, "WITHSCORES");
    const resetAt = parseInt(oldest[1]) + windowSeconds * 1000;

    return {
      allowed: false,
      remaining: 0,
      resetAt,
    };
  }
}
```

#### 5. Job Queue Design (BullMQ)

**Queue Configuration:**

```typescript
// Booking Expiration Queue
const bookingExpirationQueue = new Queue("booking-expiration", {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 1000 },
    removeOnComplete: 100,
    removeOnFail: 1000,
  },
});

// Email Queue
const emailQueue = new Queue("email", {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
    priority: 1, // Lower number = higher priority
  },
});

// Analytics Queue
const analyticsQueue = new Queue("analytics", {
  connection: redis,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: "fixed", delay: 5000 },
  },
});
```

**Job Processors:**

```typescript
// Booking Expiration Processor (runs every 1 minute)
bookingExpirationQueue.process(async (job) => {
  const expiredBookings = await prisma.booking.findMany({
    where: {
      status: "PENDING",
      expiresAt: { lte: new Date() },
    },
    take: 100,
  });

  for (const booking of expiredBookings) {
    await bookingService.expireBooking(booking.id);
  }

  return { processed: expiredBookings.length };
});

// Email Processor
emailQueue.process(async (job) => {
  const { to, subject, template, data } = job.data;
  await emailService.send(to, subject, template, data);
});

// Scheduled Jobs
const scheduler = new QueueScheduler("booking-expiration", {
  connection: redis,
});

// Add recurring job
await bookingExpirationQueue.add(
  "check-expirations",
  {},
  { repeat: { every: 60000 } }, // Every 1 minute
);
```

#### 6. Feature Flags and A/B Testing

**Key Patterns:**

```
feature:{featureName}                    # Feature flag state
feature:user:{userId}:flags              # User-specific overrides
abtest:{testName}:variant:{userId}       # A/B test variant assignment
```

#### 7. WebSocket Connection Tracking

**Key Patterns:**

```
ws:connection:{connectionId}             # Connection metadata
ws:room:{showtimeId}:connections         # Set of connection IDs
ws:user:{userId}:connections             # Set of connection IDs
```

### Redis Configuration

```typescript
// config/redis.ts
import { Redis } from "ioredis";

export const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT || "6379"),
  password: process.env.REDIS_PASSWORD,
  db: 0,
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  enableOfflineQueue: true,

  // Connection pool
  lazyConnect: false,
  keepAlive: 30000,

  // Retry strategy
  retryStrategy: (times) => {
    if (times > 3) {
      return null; // Stop retrying
    }
    return Math.min(times * 200, 2000);
  },

  // Reconnect on error
  reconnectOnError: (err) => {
    const targetErrors = ["READONLY", "ECONNREFUSED"];
    return targetErrors.some((targetError) =>
      err.message.includes(targetError),
    );
  },
});

// Separate Redis instance for pub/sub
export const redisPubSub = new Redis({
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT || "6379"),
  password: process.env.REDIS_PASSWORD,
  db: 0,
});

// Redis Cluster configuration (for production scaling)
export const redisCluster = new Redis.Cluster(
  [
    { host: "redis-node-1", port: 6379 },
    { host: "redis-node-2", port: 6379 },
    { host: "redis-node-3", port: 6379 },
  ],
  {
    redisOptions: {
      password: process.env.REDIS_PASSWORD,
    },
    clusterRetryStrategy: (times) => Math.min(times * 100, 2000),
  },
);
```

## API Design

### RESTful Endpoint Structure

#### API Versioning

All endpoints are prefixed with `/api/v1/` to support future versioning.

#### Authentication Flow

**Public Endpoints:**

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
POST   /api/v1/auth/verify-email
POST   /api/v1/auth/social/google
POST   /api/v1/auth/social/facebook
GET    /api/v1/health
GET    /api/v1/ready
```

**Protected Endpoints (require JWT):**

**User Management:**

```
GET    /api/v1/users/me
PUT    /api/v1/users/me
DELETE /api/v1/users/me
POST   /api/v1/users/me/avatar
GET    /api/v1/users/me/export-data
POST   /api/v1/users/me/delete-account
```

**Movie Catalog:**

```
GET    /api/v1/movies                    # List/search movies
GET    /api/v1/movies/:id                # Get movie details
POST   /api/v1/movies                    # Create movie (Theater Owner/Admin)
PUT    /api/v1/movies/:id                # Update movie (Theater Owner/Admin)
DELETE /api/v1/movies/:id                # Delete movie (Theater Owner/Admin)
GET    /api/v1/movies/trending           # Get trending movies
GET    /api/v1/movies/recommendations    # Get personalized recommendations
POST   /api/v1/movies/:id/reviews        # Add review
PUT    /api/v1/movies/:id/reviews/:reviewId  # Update review
DELETE /api/v1/movies/:id/reviews/:reviewId  # Delete review
```

**Theater & Showtime:**

```
GET    /api/v1/theaters                  # List theaters
GET    /api/v1/theaters/nearby           # Find nearby theaters
GET    /api/v1/theaters/:id              # Get theater details
POST   /api/v1/theaters                  # Create theater (Theater Owner/Admin)
PUT    /api/v1/theaters/:id              # Update theater (Theater Owner/Admin)
DELETE /api/v1/theaters/:id              # Delete theater (Theater Owner/Admin)

GET    /api/v1/theaters/:id/screens      # List screens
POST   /api/v1/theaters/:id/screens      # Create screen (Theater Owner/Admin)
PUT    /api/v1/screens/:id               # Update screen (Theater Owner/Admin)
DELETE /api/v1/screens/:id               # Delete screen (Theater Owner/Admin)

GET    /api/v1/showtimes                 # List showtimes (with filters)
GET    /api/v1/showtimes/:id             # Get showtime details
POST   /api/v1/showtimes                 # Create showtime (Theater Owner/Admin)
POST   /api/v1/showtimes/bulk            # Bulk create showtimes (Theater Owner/Admin)
PUT    /api/v1/showtimes/:id             # Update showtime (Theater Owner/Admin)
DELETE /api/v1/showtimes/:id             # Cancel showtime (Theater Owner/Admin)
GET    /api/v1/showtimes/:id/seats       # Get seat availability
```

**Booking:**

```
POST   /api/v1/bookings/lock-seats       # Lock seats for booking
POST   /api/v1/bookings                  # Create booking
GET    /api/v1/bookings                  # Get booking history
GET    /api/v1/bookings/:id              # Get booking details
DELETE /api/v1/bookings/:id              # Cancel booking
GET    /api/v1/bookings/:id/invoice      # Get invoice
POST   /api/v1/bookings/:id/verify       # Verify ticket (Theater Staff)
POST   /api/v1/bookings/validate-promo   # Validate promo code
```

**Payment:**

```
POST   /api/v1/payments/intent           # Create payment intent
POST   /api/v1/payments/webhooks/stripe  # Stripe webhook (public)
POST   /api/v1/payments/webhooks/razorpay # RazorPay webhook (public)
POST   /api/v1/payments/gift-cards       # Purchase gift card
POST   /api/v1/payments/gift-cards/redeem # Redeem gift card
```

**Notifications:**

```
GET    /api/v1/notifications             # Get in-app notifications
PUT    /api/v1/notifications/:id/read    # Mark as read
DELETE /api/v1/notifications/:id         # Delete notification
GET    /api/v1/notifications/unread-count # Get unread count
```

**Waitlist:**

```
POST   /api/v1/waitlist                  # Join waitlist
DELETE /api/v1/waitlist/:id              # Leave waitlist
GET    /api/v1/waitlist                  # Get user's waitlist entries
```

**Admin:**

```
GET    /api/v1/admin/analytics           # Get analytics (Admin)
GET    /api/v1/admin/users               # List users (Admin)
PUT    /api/v1/admin/users/:id/suspend   # Suspend user (Admin)
PUT    /api/v1/admin/users/:id/activate  # Activate user (Admin)
PUT    /api/v1/admin/users/:id/role      # Change user role (Admin)
GET    /api/v1/admin/content/flagged     # Get flagged content (Admin)
PUT    /api/v1/admin/content/:id/moderate # Moderate content (Admin)
GET    /api/v1/admin/reports/financial   # Financial reports (Admin)
GET    /api/v1/admin/system/health       # System health (Admin)
GET    /api/v1/admin/audit-logs          # Audit logs (Admin)
```

### Request/Response Formats

#### Standard Response Envelope

```typescript
interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    timestamp: string;
    requestId: string;
    version: string;
  };
}

// Paginated Response
interface PaginatedResponse<T> extends APIResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
```

#### Example Requests/Responses

**POST /api/v1/auth/login**

```json
// Request
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

// Response (200 OK)
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 900,
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "CUSTOMER"
    }
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00Z",
    "requestId": "req_abc123",
    "version": "v1"
  }
}
```

**POST /api/v1/bookings/lock-seats**

```json
// Request
{
  "showtimeId": "507f1f77bcf86cd799439011",
  "seatIds": ["A1", "A2", "A3"]
}

// Response (200 OK)
{
  "success": true,
  "data": {
    "lockId": "lock_xyz789",
    "seats": [
      {
        "id": "A1",
        "row": "A",
        "column": 1,
        "type": "STANDARD",
        "price": 12.50
      },
      {
        "id": "A2",
        "row": "A",
        "column": 2,
        "type": "STANDARD",
        "price": 12.50
      },
      {
        "id": "A3",
        "row": "A",
        "column": 3,
        "type": "STANDARD",
        "price": 12.50
      }
    ],
    "expiresAt": "2024-01-15T10:40:00Z",
    "totalAmount": 37.50
  }
}

// Error Response (409 Conflict)
{
  "success": false,
  "error": {
    "code": "SEATS_ALREADY_LOCKED",
    "message": "One or more seats are already locked or booked",
    "details": {
      "unavailableSeats": ["A2"]
    }
  }
}
```

**GET /api/v1/movies?genre=action&page=1&limit=20**

```json
// Response (200 OK)
{
  "success": true,
  "data": [
    {
      "id": "507f1f77bcf86cd799439011",
      "title": "Action Movie",
      "description": "An exciting action film",
      "duration": 120,
      "genres": ["action", "thriller"],
      "rating": "PG-13",
      "releaseDate": "2024-01-01T00:00:00Z",
      "languages": ["en", "es"],
      "posterImages": {
        "thumbnail": "https://cdn.example.com/posters/movie1_thumb.jpg",
        "medium": "https://cdn.example.com/posters/movie1_medium.jpg",
        "large": "https://cdn.example.com/posters/movie1_large.jpg"
      },
      "averageRating": 4.5,
      "totalReviews": 1250
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### Error Handling Patterns

#### HTTP Status Codes

- `200 OK`: Successful request
- `201 Created`: Resource created successfully
- `204 No Content`: Successful request with no response body
- `400 Bad Request`: Invalid input/validation error
- `401 Unauthorized`: Missing or invalid authentication
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource conflict (e.g., seat already booked)
- `422 Unprocessable Entity`: Semantic validation error
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error
- `503 Service Unavailable`: Service temporarily unavailable

#### Error Codes

```typescript
enum ErrorCode {
  // Authentication
  INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
  TOKEN_EXPIRED = "TOKEN_EXPIRED",
  TOKEN_INVALID = "TOKEN_INVALID",
  ACCOUNT_LOCKED = "ACCOUNT_LOCKED",
  EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED",

  // Authorization
  INSUFFICIENT_PERMISSIONS = "INSUFFICIENT_PERMISSIONS",

  // Validation
  VALIDATION_ERROR = "VALIDATION_ERROR",
  INVALID_INPUT = "INVALID_INPUT",

  // Booking
  SEATS_ALREADY_LOCKED = "SEATS_ALREADY_LOCKED",
  SEATS_ALREADY_BOOKED = "SEATS_ALREADY_BOOKED",
  BOOKING_EXPIRED = "BOOKING_EXPIRED",
  BOOKING_NOT_FOUND = "BOOKING_NOT_FOUND",
  CANCELLATION_NOT_ALLOWED = "CANCELLATION_NOT_ALLOWED",

  // Payment
  PAYMENT_FAILED = "PAYMENT_FAILED",
  PAYMENT_ALREADY_PROCESSED = "PAYMENT_ALREADY_PROCESSED",
  INVALID_PROMO_CODE = "INVALID_PROMO_CODE",
  INSUFFICIENT_GIFT_CARD_BALANCE = "INSUFFICIENT_GIFT_CARD_BALANCE",

  // Rate Limiting
  RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED",

  // General
  RESOURCE_NOT_FOUND = "RESOURCE_NOT_FOUND",
  INTERNAL_ERROR = "INTERNAL_ERROR",
  SERVICE_UNAVAILABLE = "SERVICE_UNAVAILABLE",
}
```

#### Global Error Handler

```typescript
// common/middleware/error.middleware.ts
export const errorHandler = (error: Error, context: Context) => {
  const requestId = context.headers["x-request-id"] || generateRequestId();

  // Log error with context
  logger.error({
    requestId,
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
    },
    request: {
      method: context.request.method,
      url: context.request.url,
      headers: maskSensitiveHeaders(context.request.headers),
      body: maskSensitiveData(context.request.body),
    },
    user: context.user?.id,
  });

  // Map error to HTTP response
  if (error instanceof ValidationError) {
    return context.json(
      {
        success: false,
        error: {
          code: ErrorCode.VALIDATION_ERROR,
          message: "Validation failed",
          details: error.details,
        },
        meta: { requestId, timestamp: new Date().toISOString() },
      },
      400,
    );
  }

  if (error instanceof UnauthorizedError) {
    return context.json(
      {
        success: false,
        error: {
          code: ErrorCode.TOKEN_INVALID,
          message: "Authentication required",
        },
        meta: { requestId, timestamp: new Date().toISOString() },
      },
      401,
    );
  }

  // Default to 500 for unknown errors
  return context.json(
    {
      success: false,
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        message: "An unexpected error occurred",
        details:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      meta: { requestId, timestamp: new Date().toISOString() },
    },
    500,
  );
};
```

### Input Validation with Zod

```typescript
// modules/booking/booking.schemas.ts
import { z } from "zod";

export const lockSeatsSchema = z.object({
  showtimeId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid showtime ID"),
  seatIds: z.array(z.string()).min(1).max(10, "Maximum 10 seats per booking"),
});

export const createBookingSchema = z.object({
  showtimeId: z.string().regex(/^[0-9a-fA-F]{24}$/),
  seatIds: z.array(z.string()).min(1).max(10),
  promoCode: z.string().optional(),
  pointsToRedeem: z.number().int().min(0).optional(),
  idempotencyKey: z.string().uuid().optional(),
});

export const searchMoviesSchema = z.object({
  query: z.string().optional(),
  genres: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  rating: z
    .object({
      min: z.number().min(0).max(5),
      max: z.number().min(0).max(5),
    })
    .optional(),
  releaseDate: z
    .object({
      from: z.string().datetime(),
      to: z.string().datetime(),
    })
    .optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(50).default(20),
  sortBy: z.enum(["releaseDate", "rating", "title"]).optional(),
});

// Validation middleware
export const validate = (schema: z.ZodSchema) => {
  return async (context: Context, next: () => Promise<void>) => {
    try {
      const validated = await schema.parseAsync(context.body);
      context.body = validated;
      await next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new ValidationError(error.errors);
      }
      throw error;
    }
  };
};
```

### API Versioning Strategy

1. **URL Path Versioning**: `/api/v1/`, `/api/v2/`
2. **Maintain 2 versions simultaneously**: Current and previous
3. **Deprecation Timeline**: 6 months notice before removing old version
4. **Version Header**: Include `X-API-Version` in response headers
5. **Breaking Changes**: Only in new major versions
6. **Non-breaking Changes**: Can be added to existing versions

## WebSocket Design

### Real-Time Seat Availability Architecture

The WebSocket server provides real-time updates for seat availability, ensuring all connected clients see seat locks and bookings immediately.

#### Connection Management

```typescript
// websocket/websocket.gateway.ts
import { Elysia } from "elysia";
import { ws } from "@elysiajs/websocket";

interface WebSocketData {
  userId: string;
  connectionId: string;
  showtimeRooms: Set<string>;
  lastHeartbeat: number;
}

export class WebSocketGateway {
  private connections = new Map<string, WebSocketData>();

  setup(app: Elysia) {
    return app.ws("/ws", {
      // Authentication on connection
      beforeHandle: async ({ headers, set }) => {
        const token = headers.authorization?.replace("Bearer ", "");
        if (!token) {
          set.status = 401;
          return { error: "Authentication required" };
        }

        try {
          const payload = await jwtService.verify(token);
          return { userId: payload.userId };
        } catch (error) {
          set.status = 401;
          return { error: "Invalid token" };
        }
      },

      // Connection opened
      open: async (ws) => {
        const connectionId = generateConnectionId();
        const userId = ws.data.userId;

        this.connections.set(connectionId, {
          userId,
          connectionId,
          showtimeRooms: new Set(),
          lastHeartbeat: Date.now(),
        });

        // Store in Redis for distributed tracking
        await redis.sadd(`ws:user:${userId}:connections`, connectionId);
        await redis.setex(
          `ws:connection:${connectionId}`,
          300, // 5 minutes
          JSON.stringify({ userId, connectedAt: Date.now() }),
        );

        ws.send(
          JSON.stringify({
            type: "connected",
            connectionId,
            timestamp: Date.now(),
          }),
        );

        logger.info(`WebSocket connected: ${connectionId} (user: ${userId})`);
      },

      // Message received
      message: async (ws, message) => {
        const data = JSON.parse(message as string);
        const connectionData = this.connections.get(ws.data.connectionId);

        if (!connectionData) return;

        switch (data.type) {
          case "heartbeat":
            connectionData.lastHeartbeat = Date.now();
            ws.send(
              JSON.stringify({ type: "heartbeat_ack", timestamp: Date.now() }),
            );
            break;

          case "join_showtime":
            await this.joinShowtimeRoom(ws, data.showtimeId, connectionData);
            break;

          case "leave_showtime":
            await this.leaveShowtimeRoom(ws, data.showtimeId, connectionData);
            break;

          case "request_seat_status":
            await this.sendSeatStatus(ws, data.showtimeId);
            break;

          default:
            ws.send(
              JSON.stringify({
                type: "error",
                message: "Unknown message type",
              }),
            );
        }
      },

      // Connection closed
      close: async (ws) => {
        const connectionData = this.connections.get(ws.data.connectionId);
        if (!connectionData) return;

        // Leave all rooms
        for (const showtimeId of connectionData.showtimeRooms) {
          await this.leaveShowtimeRoom(ws, showtimeId, connectionData);
        }

        // Clean up connection tracking
        await redis.srem(
          `ws:user:${connectionData.userId}:connections`,
          connectionData.connectionId,
        );
        await redis.del(`ws:connection:${connectionData.connectionId}`);

        // Release any seat locks held by this connection
        await this.releaseConnectionLocks(
          connectionData.userId,
          connectionData.connectionId,
        );

        this.connections.delete(connectionData.connectionId);

        logger.info(`WebSocket disconnected: ${connectionData.connectionId}`);
      },

      // Error handling
      error: (ws, error) => {
        logger.error("WebSocket error:", error);
      },
    });
  }

  private async joinShowtimeRoom(
    ws: any,
    showtimeId: string,
    connectionData: WebSocketData,
  ) {
    // Add to room
    connectionData.showtimeRooms.add(showtimeId);
    await redis.sadd(
      `ws:room:${showtimeId}:connections`,
      connectionData.connectionId,
    );

    // Send current seat status
    await this.sendSeatStatus(ws, showtimeId);

    ws.send(
      JSON.stringify({
        type: "joined_showtime",
        showtimeId,
        timestamp: Date.now(),
      }),
    );

    logger.info(
      `Connection ${connectionData.connectionId} joined showtime ${showtimeId}`,
    );
  }

  private async leaveShowtimeRoom(
    ws: any,
    showtimeId: string,
    connectionData: WebSocketData,
  ) {
    connectionData.showtimeRooms.delete(showtimeId);
    await redis.srem(
      `ws:room:${showtimeId}:connections`,
      connectionData.connectionId,
    );

    ws.send(
      JSON.stringify({
        type: "left_showtime",
        showtimeId,
        timestamp: Date.now(),
      }),
    );
  }

  private async sendSeatStatus(ws: any, showtimeId: string) {
    // Get locked seats from Redis
    const lockedSeats = await redis.hgetall(
      `lock:showtime:${showtimeId}:locks`,
    );

    // Get booked seats from database
    const bookings = await prisma.booking.findMany({
      where: {
        showtimeId,
        status: "CONFIRMED",
      },
      select: { seats: true },
    });

    const bookedSeatIds = bookings.flatMap((b) =>
      (b.seats as any[]).map((s) => s.seatId),
    );

    ws.send(
      JSON.stringify({
        type: "seat_status",
        showtimeId,
        lockedSeats: Object.entries(lockedSeats).map(([seatId, data]) => ({
          seatId,
          ...JSON.parse(data),
        })),
        bookedSeats: bookedSeatIds,
        timestamp: Date.now(),
      }),
    );
  }

  private async releaseConnectionLocks(userId: string, connectionId: string) {
    const lockedSeats = await redis.smembers(`lock:user:${userId}:seats`);
    if (lockedSeats.length > 0) {
      // Release locks and notify
      for (const seatId of lockedSeats) {
        // Extract showtimeId from lock key pattern
        const keys = await redis.keys(`lock:seat:*:${seatId}`);
        for (const key of keys) {
          const showtimeId = key.split(":")[2];
          await seatLockService.releaseSeats(showtimeId, [seatId], userId);
          await this.broadcastSeatUpdate(showtimeId, {
            type: "unlocked",
            seatIds: [seatId],
            timestamp: Date.now(),
          });
        }
      }
    }
  }

  // Broadcast to all connections in a showtime room
  async broadcastSeatUpdate(showtimeId: string, update: SeatUpdateEvent) {
    const connectionIds = await redis.smembers(
      `ws:room:${showtimeId}:connections`,
    );

    const message = JSON.stringify({
      type: "seat_update",
      showtimeId,
      ...update,
    });

    // Publish to Redis pub/sub for multi-server support
    await redisPubSub.publish(`showtime:${showtimeId}:updates`, message);

    // Send to local connections
    for (const connectionId of connectionIds) {
      const connectionData = this.connections.get(connectionId);
      if (connectionData) {
        // Find WebSocket instance and send
        // (Implementation depends on how ElysiaJS exposes WebSocket instances)
      }
    }
  }
}

interface SeatUpdateEvent {
  type: "locked" | "unlocked" | "booked";
  seatIds: string[];
  userId?: string;
  expiresAt?: number;
  timestamp: number;
}
```

#### Message Protocols

**Client → Server Messages:**

```typescript
// Heartbeat (every 30 seconds)
{
  "type": "heartbeat"
}

// Join showtime room
{
  "type": "join_showtime",
  "showtimeId": "507f1f77bcf86cd799439011"
}

// Leave showtime room
{
  "type": "leave_showtime",
  "showtimeId": "507f1f77bcf86cd799439011"
}

// Request current seat status
{
  "type": "request_seat_status",
  "showtimeId": "507f1f77bcf86cd799439011"
}
```

**Server → Client Messages:**

```typescript
// Connection established
{
  "type": "connected",
  "connectionId": "conn_abc123",
  "timestamp": 1705320000000
}

// Heartbeat acknowledgment
{
  "type": "heartbeat_ack",
  "timestamp": 1705320000000
}

// Joined showtime room
{
  "type": "joined_showtime",
  "showtimeId": "507f1f77bcf86cd799439011",
  "timestamp": 1705320000000
}

// Current seat status
{
  "type": "seat_status",
  "showtimeId": "507f1f77bcf86cd799439011",
  "lockedSeats": [
    {
      "seatId": "A1",
      "userId": "user123",
      "expiresAt": 1705320600000
    }
  ],
  "bookedSeats": ["A5", "A6", "A7"],
  "timestamp": 1705320000000
}

// Seat update (broadcast)
{
  "type": "seat_update",
  "showtimeId": "507f1f77bcf86cd799439011",
  "updateType": "locked",
  "seatIds": ["B3", "B4"],
  "userId": "user456",
  "expiresAt": 1705320600000,
  "timestamp": 1705320000000
}

// Error
{
  "type": "error",
  "message": "Invalid showtime ID",
  "timestamp": 1705320000000
}
```

#### Heartbeat Mechanism

```typescript
// Client-side heartbeat (JavaScript example)
class WebSocketClient {
  private ws: WebSocket;
  private heartbeatInterval: NodeJS.Timeout;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(token: string) {
    this.ws = new WebSocket(`wss://api.cineplus.com/ws`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    this.ws.on("open", () => {
      console.log("WebSocket connected");
      this.reconnectAttempts = 0;
      this.startHeartbeat();
    });

    this.ws.on("message", (data) => {
      const message = JSON.parse(data.toString());
      this.handleMessage(message);
    });

    this.ws.on("close", () => {
      console.log("WebSocket disconnected");
      this.stopHeartbeat();
      this.reconnect();
    });

    this.ws.on("error", (error) => {
      console.error("WebSocket error:", error);
    });
  }

  private startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: "heartbeat" }));
      }
    }, 30000); // 30 seconds
  }

  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
  }

  private reconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error("Max reconnection attempts reached");
      return;
    }

    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    this.reconnectAttempts++;

    setTimeout(() => {
      console.log(`Reconnecting... (attempt ${this.reconnectAttempts})`);
      this.connect(this.token);
    }, delay);
  }

  joinShowtime(showtimeId: string) {
    this.ws.send(
      JSON.stringify({
        type: "join_showtime",
        showtimeId,
      }),
    );
  }

  leaveShowtime(showtimeId: string) {
    this.ws.send(
      JSON.stringify({
        type: "leave_showtime",
        showtimeId,
      }),
    );
  }
}
```

#### Scaling WebSocket Servers

For horizontal scaling across multiple WebSocket servers:

1. **Redis Pub/Sub**: Broadcast messages across all server instances
2. **Sticky Sessions**: Use load balancer sticky sessions to route connections to same server
3. **Connection State in Redis**: Store connection metadata in Redis for cross-server awareness

```typescript
// Subscribe to showtime updates (on each server instance)
redisPubSub.subscribe("showtime:*:updates", (message, channel) => {
  const showtimeId = channel.split(":")[1];
  const update = JSON.parse(message);

  // Broadcast to local connections in this showtime room
  const localConnections = Array.from(this.connections.values()).filter(
    (conn) => conn.showtimeRooms.has(showtimeId),
  );

  for (const conn of localConnections) {
    // Send update to WebSocket
  }
});
```

## Booking System Design

### Seat Locking Algorithm

The seat locking mechanism prevents double bookings through distributed locks with automatic expiration.

#### Lock Acquisition Flow

```
1. User selects seats → POST /api/v1/bookings/lock-seats
2. Server attempts to acquire Redis locks atomically
3. If successful:
   - Store lock with 10-minute TTL
   - Track user's locks for cleanup
   - Broadcast lock event via WebSocket
   - Return lock confirmation
4. If failed:
   - Return conflict error with unavailable seats
5. User proceeds to payment within 10 minutes
6. On payment success:
   - Create booking record
   - Release locks
   - Broadcast booking event
7. On lock expiration:
   - Redis auto-expires lock
   - Background job detects expiration
   - Broadcast unlock event
```

#### Concurrent Booking Prevention

**Atomic Operations:**

```typescript
class BookingService {
  async createBooking(
    data: CreateBookingDTO,
    userId: string,
  ): Promise<Booking> {
    // Start database transaction
    return await prisma.$transaction(
      async (tx) => {
        // 1. Verify seat locks are owned by this user
        const lockVerified = await this.verifySeatLocks(
          data.showtimeId,
          data.seatIds,
          userId,
        );

        if (!lockVerified) {
          throw new ConflictError("Seat locks expired or not owned by user");
        }

        // 2. Double-check seats are not booked (race condition protection)
        const existingBookings = await tx.booking.findMany({
          where: {
            showtimeId: data.showtimeId,
            status: "CONFIRMED",
            seats: {
              path: "$[*].seatId",
              array_contains: data.seatIds,
            },
          },
        });

        if (existingBookings.length > 0) {
          throw new ConflictError("One or more seats are already booked");
        }

        // 3. Create booking with optimistic locking
        const booking = await tx.booking.create({
          data: {
            bookingReference: generateBookingReference(),
            userId,
            showtimeId: data.showtimeId,
            seats: data.seats,
            seatCount: data.seatIds.length,
            subtotal: data.subtotal,
            tax: data.tax,
            totalAmount: data.totalAmount,
            status: "PENDING",
            paymentStatus: "PENDING",
            qrCode: generateQRCode(),
            expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
          },
        });

        // 4. Update showtime availability (denormalized counter)
        await tx.showtime.update({
          where: { id: data.showtimeId },
          data: {
            availableSeats: { decrement: data.seatIds.length },
            occupancyRate: {
              // Recalculate: (totalSeats - availableSeats) / totalSeats
            },
          },
        });

        // 5. Release seat locks (outside transaction for performance)
        await seatLockService.releaseSeats(
          data.showtimeId,
          data.seatIds,
          userId,
        );

        // 6. Broadcast booking event
        await websocketGateway.broadcastSeatUpdate(data.showtimeId, {
          type: "booked",
          seatIds: data.seatIds,
          timestamp: Date.now(),
        });

        // 7. Queue booking expiration job
        await jobQueue.addJob(
          "booking-expiration",
          {
            bookingId: booking.id,
            expiresAt: booking.expiresAt,
          },
          {
            delay: 10 * 60 * 1000, // 10 minutes
          },
        );

        return booking;
      },
      {
        isolationLevel: "Serializable", // Highest isolation level
        timeout: 10000, // 10 second timeout
      },
    );
  }

  private async verifySeatLocks(
    showtimeId: string,
    seatIds: string[],
    userId: string,
  ): Promise<boolean> {
    const pipeline = redis.pipeline();

    for (const seatId of seatIds) {
      pipeline.get(`lock:seat:${showtimeId}:${seatId}`);
    }

    const results = await pipeline.exec();

    return results.every(([err, lockUserId]) => lockUserId === userId);
  }
}
```

### Booking Lifecycle State Machine

```
PENDING → CONFIRMED → (end state)
   ↓
EXPIRED
   ↓
(end state)

CONFIRMED → CANCELLED → (end state)
```

**State Transitions:**

```typescript
enum BookingStatus {
  PENDING = "PENDING", // Initial state after seat lock
  CONFIRMED = "CONFIRMED", // Payment successful
  EXPIRED = "EXPIRED", // Payment not completed in time
  CANCELLED = "CANCELLED", // User cancelled
}

class BookingStateMachine {
  async transition(
    bookingId: string,
    toStatus: BookingStatus,
    context: TransitionContext,
  ): Promise<Booking> {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundError("Booking not found");
    }

    // Validate transition
    const validTransitions: Record<BookingStatus, BookingStatus[]> = {
      [BookingStatus.PENDING]: [BookingStatus.CONFIRMED, BookingStatus.EXPIRED],
      [BookingStatus.CONFIRMED]: [BookingStatus.CANCELLED],
      [BookingStatus.EXPIRED]: [],
      [BookingStatus.CANCELLED]: [],
    };

    if (!validTransitions[booking.status].includes(toStatus)) {
      throw new InvalidTransitionError(
        `Cannot transition from ${booking.status} to ${toStatus}`,
      );
    }

    // Execute transition
    switch (toStatus) {
      case BookingStatus.CONFIRMED:
        return await this.confirmBooking(booking, context);
      case BookingStatus.EXPIRED:
        return await this.expireBooking(booking);
      case BookingStatus.CANCELLED:
        return await this.cancelBooking(booking, context);
      default:
        throw new Error(`Unknown status: ${toStatus}`);
    }
  }

  private async confirmBooking(
    booking: Booking,
    context: TransitionContext,
  ): Promise<Booking> {
    return await prisma.$transaction(async (tx) => {
      // Update booking
      const updated = await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.CONFIRMED,
          paymentStatus: "COMPLETED",
          paymentId: context.paymentId,
          paymentMethod: context.paymentMethod,
        },
      });

      // Award loyalty points
      const pointsEarned = Math.floor(booking.totalAmount);
      await tx.user.update({
        where: { id: booking.userId },
        data: { loyaltyPoints: { increment: pointsEarned } },
      });

      await tx.pointsTransaction.create({
        data: {
          userId: booking.userId,
          type: "earned",
          points: pointsEarned,
          description: `Earned from booking ${booking.bookingReference}`,
          bookingId: booking.id,
        },
      });

      // Generate invoice
      await jobQueue.addJob("generate-invoice", { bookingId: booking.id });

      // Send confirmation notification
      await jobQueue.addJob("send-notification", {
        type: "booking-confirmation",
        bookingId: booking.id,
      });

      // Log audit event
      await tx.auditLog.create({
        data: {
          userId: booking.userId,
          action: "booking.confirmed",
          entityType: "booking",
          entityId: booking.id,
          metadata: { paymentId: context.paymentId },
        },
      });

      return updated;
    });
  }

  private async expireBooking(booking: Booking): Promise<Booking> {
    return await prisma.$transaction(async (tx) => {
      // Update booking
      const updated = await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.EXPIRED,
          paymentStatus: "FAILED",
        },
      });

      // Release seats back to showtime
      await tx.showtime.update({
        where: { id: booking.showtimeId },
        data: {
          availableSeats: { increment: booking.seatCount },
        },
      });

      // Broadcast seat availability
      await websocketGateway.broadcastSeatUpdate(booking.showtimeId, {
        type: "unlocked",
        seatIds: (booking.seats as any[]).map((s) => s.seatId),
        timestamp: Date.now(),
      });

      // Notify waitlist
      await this.notifyWaitlist(booking.showtimeId, booking.seatCount);

      return updated;
    });
  }

  private async cancelBooking(
    booking: Booking,
    context: TransitionContext,
  ): Promise<Booking> {
    // Check cancellation policy
    const showtime = await prisma.showtime.findUnique({
      where: { id: booking.showtimeId },
    });

    const hoursUntilShow =
      (showtime.startTime.getTime() - Date.now()) / (1000 * 60 * 60);

    if (hoursUntilShow < 2) {
      throw new CancellationNotAllowedError(
        "Cancellation not allowed less than 2 hours before showtime",
      );
    }

    // Calculate refund amount
    let refundPercentage = 0;
    if (hoursUntilShow >= 24) {
      refundPercentage = 100;
    } else if (hoursUntilShow >= 2) {
      refundPercentage = 50;
    }

    const refundAmount = (booking.totalAmount * refundPercentage) / 100;

    return await prisma.$transaction(async (tx) => {
      // Update booking
      const updated = await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
          cancellationReason: context.reason,
          refundAmount,
          refundStatus: refundAmount > 0 ? "PENDING" : null,
        },
      });

      // Release seats
      await tx.showtime.update({
        where: { id: booking.showtimeId },
        data: {
          availableSeats: { increment: booking.seatCount },
        },
      });

      // Process refund if applicable
      if (refundAmount > 0) {
        await jobQueue.addJob("process-refund", {
          bookingId: booking.id,
          amount: refundAmount,
        });
      }

      // Deduct loyalty points if used
      if (booking.pointsUsed > 0) {
        await tx.user.update({
          where: { id: booking.userId },
          data: { loyaltyPoints: { decrement: booking.pointsUsed } },
        });
      }

      // Broadcast availability
      await websocketGateway.broadcastSeatUpdate(booking.showtimeId, {
        type: "unlocked",
        seatIds: (booking.seats as any[]).map((s) => s.seatId),
        timestamp: Date.now(),
      });

      // Send cancellation notification
      await jobQueue.addJob("send-notification", {
        type: "booking-cancellation",
        bookingId: booking.id,
      });

      return updated;
    });
  }
}
```

## Payment Integration Design

### Stripe and RazorPay Integration

#### Payment Intent Creation

```typescript
class PaymentService {
  async createPaymentIntent(
    bookingId: string,
    idempotencyKey: string,
  ): Promise<PaymentIntentResponse> {
    // Check idempotency
    const existing = await redis.get(`payment:idempotency:${idempotencyKey}`);
    if (existing) {
      return JSON.parse(existing);
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { user: true },
    });

    if (!booking || booking.status !== "PENDING") {
      throw new InvalidBookingError(
        "Booking not found or not in pending state",
      );
    }

    // Create payment intent with preferred provider
    const provider = this.selectProvider(booking.user.country);
    let intent;

    if (provider === "stripe") {
      intent = await this.stripeProvider.createIntent({
        amount: Math.round(booking.totalAmount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          bookingId: booking.id,
          userId: booking.userId,
        },
        idempotencyKey,
      });
    } else {
      intent = await this.razorpayProvider.createOrder({
        amount: Math.round(booking.totalAmount * 100),
        currency: "INR",
        notes: {
          bookingId: booking.id,
          userId: booking.userId,
        },
      });
    }

    // Store transaction record
    await prisma.transaction.create({
      data: {
        bookingId: booking.id,
        transactionId: intent.id,
        provider,
        type: "PAYMENT",
        amount: booking.totalAmount,
        currency: intent.currency,
        status: "PENDING",
        idempotencyKey,
      },
    });

    const response = {
      intentId: intent.id,
      clientSecret: intent.client_secret,
      amount: booking.totalAmount,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    };

    // Cache for idempotency (24 hours)
    await redis.setex(
      `payment:idempotency:${idempotencyKey}`,
      86400,
      JSON.stringify(response),
    );

    return response;
  }

  private selectProvider(country: string): "stripe" | "razorpay" {
    // Use RazorPay for India, Stripe for others
    return country === "IN" ? "razorpay" : "stripe";
  }
}
```

#### Webhook Handling

```typescript
class WebhookHandler {
  async handleStripeWebhook(signature: string, payload: any): Promise<void> {
    // Verify webhook signature
    const event = await this.stripeProvider.verifyWebhook(signature, payload);

    switch (event.type) {
      case "payment_intent.succeeded":
        await this.handlePaymentSuccess(event.data.object);
        break;
      case "payment_intent.payment_failed":
        await this.handlePaymentFailure(event.data.object);
        break;
      case "charge.refunded":
        await this.handleRefundCompleted(event.data.object);
        break;
      default:
        logger.info(`Unhandled Stripe event: ${event.type}`);
    }
  }

  private async handlePaymentSuccess(paymentIntent: any): Promise<void> {
    const transaction = await prisma.transaction.findUnique({
      where: { transactionId: paymentIntent.id },
      include: { booking: true },
    });

    if (!transaction) {
      logger.error(
        `Transaction not found for payment intent: ${paymentIntent.id}`,
      );
      return;
    }

    // Update transaction
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status: "COMPLETED",
        metadata: paymentIntent,
      },
    });

    // Confirm booking
    await bookingStateMachine.transition(
      transaction.bookingId,
      BookingStatus.CONFIRMED,
      {
        paymentId: paymentIntent.id,
        paymentMethod: paymentIntent.payment_method_types[0],
      },
    );

    logger.info(`Payment successful for booking: ${transaction.bookingId}`);
  }

  private async handlePaymentFailure(paymentIntent: any): Promise<void> {
    const transaction = await prisma.transaction.findUnique({
      where: { transactionId: paymentIntent.id },
    });

    if (!transaction) return;

    await prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status: "FAILED",
        failureReason: paymentIntent.last_payment_error?.message,
      },
    });

    // Send payment failure notification
    await jobQueue.addJob("send-notification", {
      type: "payment-failure",
      bookingId: transaction.bookingId,
    });

    logger.warn(`Payment failed for booking: ${transaction.bookingId}`);
  }
}
```

#### Refund Processing

```typescript
class RefundService {
  async processRefund(
    bookingId: string,
    reason: string,
  ): Promise<RefundResponse> {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { transactions: true },
    });

    if (!booking || booking.status !== "CANCELLED") {
      throw new InvalidBookingError("Booking not eligible for refund");
    }

    const paymentTransaction = booking.transactions.find(
      (t) => t.type === "PAYMENT" && t.status === "COMPLETED",
    );

    if (!paymentTransaction) {
      throw new PaymentNotFoundError("No completed payment found");
    }

    // Create refund with retry logic
    let refund;
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        if (paymentTransaction.provider === "stripe") {
          refund = await this.stripeProvider.createRefund({
            payment_intent: paymentTransaction.transactionId,
            amount: Math.round(booking.refundAmount * 100),
            reason: "requested_by_customer",
            metadata: { bookingId, reason },
          });
        } else {
          refund = await this.razorpayProvider.createRefund({
            payment_id: paymentTransaction.transactionId,
            amount: Math.round(booking.refundAmount * 100),
            notes: { bookingId, reason },
          });
        }
        break;
      } catch (error) {
        attempts++;
        if (attempts >= maxAttempts) throw error;
        await new Promise((resolve) =>
          setTimeout(resolve, Math.pow(2, attempts) * 1000),
        );
      }
    }

    // Record refund transaction
    await prisma.transaction.create({
      data: {
        bookingId,
        transactionId: refund.id,
        provider: paymentTransaction.provider,
        type: "REFUND",
        amount: booking.refundAmount,
        currency: paymentTransaction.currency,
        status: "PROCESSING",
        idempotencyKey: `refund-${bookingId}-${Date.now()}`,
      },
    });

    // Update booking refund status
    await prisma.booking.update({
      where: { id: bookingId },
      data: { refundStatus: "PROCESSING" },
    });

    // Send refund notification
    await jobQueue.addJob("send-notification", {
      type: "refund-initiated",
      bookingId,
    });

    return {
      refundId: refund.id,
      amount: booking.refundAmount,
      status: "processing",
      estimatedArrival: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 business days
    };
  }
}
```

## Notification System Design

### Multi-Channel Notification Architecture

```typescript
class NotificationService {
  async sendBookingConfirmation(bookingId: string): Promise<void> {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        user: true,
        showtime: {
          include: {
            movie: true,
            screen: {
              include: { theater: true },
            },
          },
        },
      },
    });

    if (!booking) return;

    const templateData = {
      userName: booking.user.name,
      bookingReference: booking.bookingReference,
      movieTitle: booking.showtime.movie.title,
      theaterName: booking.showtime.screen.theater.name,
      showtime: booking.showtime.startTime,
      seats: booking.seats,
      totalAmount: booking.totalAmount,
      qrCode: booking.qrCode,
    };

    // Send via all enabled channels
    const channels: Promise<void>[] = [];

    // Email (always sent)
    channels.push(
      this.emailChannel.send({
        to: booking.user.email,
        template: "booking-confirmation",
        data: templateData,
      }),
    );

    // SMS (if phone number provided and user opted in)
    if (booking.user.phoneNumber && booking.user.notificationPrefs.sms) {
      channels.push(
        this.smsChannel.send({
          to: booking.user.phoneNumber,
          template: "booking-confirmation-sms",
          data: templateData,
        }),
      );
    }

    // Push notification (if device tokens exist)
    const deviceTokens = await prisma.deviceToken.findMany({
      where: { userId: booking.userId, isActive: true },
    });

    if (deviceTokens.length > 0) {
      channels.push(
        this.pushChannel.send({
          tokens: deviceTokens.map((dt) => dt.token),
          notification: {
            title: "Booking Confirmed!",
            body: `Your booking for ${booking.showtime.movie.title} is confirmed`,
            data: { bookingId, type: "booking-confirmation" },
          },
        }),
      );
    }

    // In-app notification
    channels.push(
      prisma.inAppNotification
        .create({
          data: {
            userId: booking.userId,
            type: "booking",
            title: "Booking Confirmed",
            message: `Your booking for ${booking.showtime.movie.title} is confirmed`,
            data: { bookingId },
          },
        })
        .then(() => {}),
    );

    // Execute all channels in parallel
    await Promise.allSettled(channels);
  }
}

// Email Channel with retry
class EmailChannel {
  async send(params: EmailParams): Promise<void> {
    const job = await emailQueue.add("send-email", params, {
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      priority: this.getPriority(params.template),
    });

    // Log email attempt
    await prisma.emailLog.create({
      data: {
        to: params.to,
        subject: this.getSubject(params.template),
        template: params.template,
        status: "pending",
      },
    });
  }

  private getPriority(template: string): number {
    // Higher priority for transactional emails
    const priorities: Record<string, number> = {
      "booking-confirmation": 1,
      "payment-failure": 1,
      "booking-reminder": 2,
      promotional: 3,
    };
    return priorities[template] || 2;
  }
}

// SMS Channel
class SMSChannel {
  async send(params: SMSParams): Promise<void> {
    try {
      const result = await twilioClient.messages.create({
        to: params.to,
        from: process.env.TWILIO_PHONE_NUMBER,
        body: this.renderTemplate(params.template, params.data),
      });

      await prisma.smsLog.create({
        data: {
          to: params.to,
          message: result.body,
          status: "sent",
          sentAt: new Date(),
        },
      });
    } catch (error) {
      await prisma.smsLog.create({
        data: {
          to: params.to,
          message: this.renderTemplate(params.template, params.data),
          status: "failed",
          error: error.message,
        },
      });

      logger.error("SMS send failed:", error);
    }
  }

  private renderTemplate(template: string, data: any): string {
    const templates: Record<string, (data: any) => string> = {
      "booking-confirmation-sms": (d) =>
        `CinePlus: Booking confirmed! ${d.movieTitle} at ${d.theaterName}. Ref: ${d.bookingReference}`,
      "booking-reminder-sms": (d) =>
        `CinePlus: Reminder - ${d.movieTitle} starts in 2 hours. Ref: ${d.bookingReference}`,
    };

    const renderer = templates[template];
    if (!renderer) throw new Error(`Unknown SMS template: ${template}`);

    const message = renderer(data);

    // Ensure 160 character limit
    return message.length > 160 ? message.substring(0, 157) + "..." : message;
  }
}

// Push Notification Channel
class PushChannel {
  async send(params: PushParams): Promise<void> {
    try {
      const response = await fcmAdmin.messaging().sendMulticast({
        tokens: params.tokens,
        notification: {
          title: params.notification.title,
          body: params.notification.body,
        },
        data: params.notification.data,
        android: {
          priority: "high",
          notification: {
            sound: "default",
            clickAction: "FLUTTER_NOTIFICATION_CLICK",
          },
        },
        apns: {
          payload: {
            aps: {
              sound: "default",
              badge: 1,
            },
          },
        },
      });

      // Remove invalid tokens
      if (response.failureCount > 0) {
        const invalidTokens = response.responses
          .map((r, i) => (r.success ? null : params.tokens[i]))
          .filter((t) => t !== null);

        await prisma.deviceToken.updateMany({
          where: { token: { in: invalidTokens } },
          data: { isActive: false },
        });
      }
    } catch (error) {
      logger.error("Push notification failed:", error);
    }
  }
}
```

## Background Jobs Design

### Job Types and Scheduling

```typescript
// jobs/processors/booking-expiration.processor.ts
export class BookingExpirationProcessor {
  async process(): Promise<void> {
    const expiredBookings = await prisma.booking.findMany({
      where: {
        status: "PENDING",
        expiresAt: { lte: new Date() },
      },
      take: 100,
    });

    for (const booking of expiredBookings) {
      try {
        await bookingStateMachine.transition(
          booking.id,
          BookingStatus.EXPIRED,
          {},
        );
        logger.info(`Expired booking: ${booking.id}`);
      } catch (error) {
        logger.error(`Failed to expire booking ${booking.id}:`, error);
      }
    }
  }
}

// Schedule: Every 1 minute
await bookingExpirationQueue.add(
  "check-expirations",
  {},
  { repeat: { every: 60000 } },
);

// jobs/processors/analytics.processor.ts
export class AnalyticsProcessor {
  async process(): Promise<void> {
    const now = new Date();
    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);

    // Aggregate booking metrics
    const bookingMetrics = await prisma.booking.aggregate({
      where: {
        createdAt: { gte: fifteenMinutesAgo },
      },
      _count: true,
      _sum: { totalAmount: true },
    });

    // Store in time-series format
    await redis.zadd(
      "analytics:bookings:timeseries",
      now.getTime(),
      JSON.stringify({
        timestamp: now,
        count: bookingMetrics._count,
        revenue: bookingMetrics._sum.totalAmount,
      }),
    );

    // Keep only last 7 days
    const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    await redis.zremrangebyscore(
      "analytics:bookings:timeseries",
      0,
      sevenDaysAgo,
    );
  }
}

// Schedule: Every 15 minutes
await analyticsQueue.add(
  "aggregate-metrics",
  {},
  { repeat: { every: 15 * 60 * 1000 } },
);

// jobs/processors/trending-movies.processor.ts
export class TrendingMoviesProcessor {
  async process(): Promise<void> {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Calculate trending scores
    const movieScores = await prisma.booking.groupBy({
      by: ["showtimeId"],
      where: {
        status: "CONFIRMED",
        createdAt: { gte: sevenDaysAgo },
      },
      _count: true,
      _sum: { totalAmount: true },
    });

    // Get movie IDs from showtimes
    const showtimes = await prisma.showtime.findMany({
      where: {
        id: { in: movieScores.map((ms) => ms.showtimeId) },
      },
      select: { id: true, movieId: true },
    });

    const showtimeToMovie = new Map(showtimes.map((st) => [st.id, st.movieId]));

    // Aggregate by movie
    const movieTrending = new Map<string, number>();

    for (const score of movieScores) {
      const movieId = showtimeToMovie.get(score.showtimeId);
      if (!movieId) continue;

      // Score = bookings * 10 + revenue
      const trendingScore = score._count * 10 + (score._sum.totalAmount || 0);
      movieTrending.set(
        movieId,
        (movieTrending.get(movieId) || 0) + trendingScore,
      );
    }

    // Update movie trending scores
    for (const [movieId, score] of movieTrending.entries()) {
      await prisma.movie.update({
        where: { id: movieId },
        data: { trendingScore: score },
      });
    }

    // Cache top 20 trending movies
    const trending = await prisma.movie.findMany({
      where: { trendingScore: { gt: 0 } },
      orderBy: { trendingScore: "desc" },
      take: 20,
    });

    await redis.setex(
      "cache:trending:movies",
      6 * 60 * 60, // 6 hours
      JSON.stringify(trending),
    );

    logger.info(`Updated trending movies: ${trending.length} movies`);
  }
}

// Schedule: Every 6 hours
await trendingQueue.add(
  "update-trending",
  {},
  { repeat: { cron: "0 */6 * * *" } },
);
```

### Job Failure Handling

```typescript
// Configure dead letter queue
const deadLetterQueue = new Queue("dead-letter", { connection: redis });

// Job failure handler
bookingExpirationQueue.on("failed", async (job, error) => {
  logger.error(`Job ${job.id} failed:`, error);

  if (job.attemptsMade >= job.opts.attempts) {
    // Move to dead letter queue
    await deadLetterQueue.add("failed-job", {
      originalQueue: "booking-expiration",
      jobId: job.id,
      data: job.data,
      error: error.message,
      failedAt: new Date(),
    });

    // Alert operations team
    await alertService.sendAlert({
      severity: "high",
      message: `Job ${job.id} permanently failed after ${job.attemptsMade} attempts`,
      details: { jobData: job.data, error: error.message },
    });
  }
});
```

## Security Design

### Authentication and Authorization Flow

```typescript
// Middleware: JWT Authentication
export const authMiddleware = async (
  context: Context,
  next: () => Promise<void>,
) => {
  const token = context.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    throw new UnauthorizedError("Authentication required");
  }

  try {
    const payload = await jwtService.verify(token);

    // Check if session is still valid
    const session = await redis.get(`session:${payload.sessionId}`);
    if (!session) {
      throw new UnauthorizedError("Session expired");
    }

    // Attach user to context
    context.user = {
      id: payload.userId,
      role: payload.role,
      sessionId: payload.sessionId,
    };

    await next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new UnauthorizedError("Token expired");
    }
    throw new UnauthorizedError("Invalid token");
  }
};

// Middleware: Role-Based Access Control
export const requireRole = (...roles: UserRole[]) => {
  return async (context: Context, next: () => Promise<void>) => {
    if (!context.user) {
      throw new UnauthorizedError("Authentication required");
    }

    if (!roles.includes(context.user.role)) {
      throw new ForbiddenError("Insufficient permissions");
    }

    await next();
  };
};

// Usage
app.post(
  "/api/v1/movies",
  authMiddleware,
  requireRole("THEATER_OWNER", "ADMIN"),
  createMovie,
);
```

### Input Validation with Zod

All request inputs are validated using Zod schemas before processing.

### Encryption Strategy

```typescript
// Password hashing
import bcrypt from "bcrypt";

export class CryptoService {
  async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, 12); // Cost factor 12
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  // Encrypt sensitive data (PII)
  encryptPII(data: string): string {
    const cipher = crypto.createCipheriv(
      "aes-256-gcm",
      Buffer.from(process.env.ENCRYPTION_KEY, "hex"),
      crypto.randomBytes(16),
    );

    let encrypted = cipher.update(data, "utf8", "hex");
    encrypted += cipher.final("hex");

    const authTag = cipher.getAuthTag();
    return `${encrypted}:${authTag.toString("hex")}`;
  }

  decryptPII(encryptedData: string): string {
    const [encrypted, authTag] = encryptedData.split(":");

    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      Buffer.from(process.env.ENCRYPTION_KEY, "hex"),
      crypto.randomBytes(16),
    );

    decipher.setAuthTag(Buffer.from(authTag, "hex"));

    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  }
}
```

### Rate Limiting

Implemented using Redis sliding window algorithm (see Redis Architecture section).

## Performance Optimization

### Caching Layers

1. **Application Cache**: Redis for frequently accessed data
2. **Database Query Cache**: Prisma query result caching
3. **CDN Cache**: Cloudinary for media assets
4. **HTTP Cache**: Response caching with ETags

### Database Query Optimization

```typescript
// Use indexes effectively
await prisma.booking.findMany({
  where: {
    userId: "user123", // Indexed
    status: "CONFIRMED", // Indexed
    createdAt: { gte: startDate }, // Indexed
  },
});

// Use select to fetch only needed fields
await prisma.movie.findMany({
  select: {
    id: true,
    title: true,
    posterImages: true,
  },
});

// Use aggregation pipelines for analytics
const stats = await prisma.booking.aggregate({
  where: { status: "CONFIRMED" },
  _count: true,
  _sum: { totalAmount: true },
  _avg: { totalAmount: true },
});

// Batch operations
await prisma.booking.createMany({
  data: bookingsToCreate,
  skipDuplicates: true,
});
```

### Connection Pooling

```typescript
// Prisma connection pool configuration
datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")

  // Connection pool settings
  connection_limit = 100
  pool_timeout = 10
}

// Redis connection pool (via ioredis)
const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: 6379,
  maxRetriesPerRequest: 3,
  lazyConnect: false,
  keepAlive: 30000
});
```

### Response Compression

```typescript
import { compression } from "@elysiajs/compression";

app.use(
  compression({
    threshold: 1024, // Compress responses > 1KB
    level: 6, // Compression level (0-9)
    filter: (req) => {
      // Skip compression for already compressed content
      const contentType = req.headers["content-type"];
      return !contentType?.includes("image") && !contentType?.includes("video");
    },
  }),
);
```

## Monitoring and Logging

### Structured Logging with Winston

```typescript
import winston from "winston";

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  defaultMeta: {
    service: "cineplus-backend",
    environment: process.env.NODE_ENV,
  },
  transports: [
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
      maxsize: 10485760, // 10MB
      maxFiles: 30,
    }),
    new winston.transports.File({
      filename: "logs/combined.log",
      maxsize: 10485760,
      maxFiles: 30,
    }),
  ],
});

// Console logging in development
if (process.env.NODE_ENV !== "production") {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
      ),
    }),
  );
}

// Mask sensitive data
const maskSensitiveData = (data: any): any => {
  const sensitive = ["password", "token", "secret", "apiKey", "cardNumber"];
  // Implementation to recursively mask sensitive fields
  return data;
};
```

### Metrics Collection

```typescript
// Prometheus metrics endpoint
app.get("/metrics", async (context) => {
  const metrics = {
    // API metrics
    http_requests_total: await redis.get("metrics:http:requests:total"),
    http_request_duration_seconds: await redis.hgetall("metrics:http:duration"),

    // Database metrics
    db_connections_active: await prisma.$metrics.json(),
    db_query_duration_seconds: await redis.hgetall("metrics:db:duration"),

    // Cache metrics
    cache_hits_total: await redis.get("metrics:cache:hits"),
    cache_misses_total: await redis.get("metrics:cache:misses"),

    // WebSocket metrics
    ws_connections_active: await redis.scard("ws:connections:active"),

    // Job queue metrics
    jobs_pending: await bookingExpirationQueue.count(),
    jobs_completed: await redis.get("metrics:jobs:completed"),
    jobs_failed: await redis.get("metrics:jobs:failed"),
  };

  return context.text(formatPrometheusMetrics(metrics));
});
```

### Health Checks

```typescript
app.get("/health", async (context) => {
  const health = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    checks: {
      database: await checkDatabase(),
      redis: await checkRedis(),
      jobQueue: await checkJobQueue(),
    },
  };

  const allHealthy = Object.values(health.checks).every(
    (c) => c.status === "healthy",
  );

  return context.json(health, allHealthy ? 200 : 503);
});

async function checkDatabase(): Promise<HealthCheck> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: "healthy", responseTime: 0 };
  } catch (error) {
    return { status: "unhealthy", error: error.message };
  }
}

async function checkRedis(): Promise<HealthCheck> {
  try {
    await redis.ping();
    return { status: "healthy", responseTime: 0 };
  } catch (error) {
    return { status: "unhealthy", error: error.message };
  }
}
```

## Error Handling

### Global Error Handler

Centralized error handling ensures consistent error responses and proper logging (see API Design section for implementation details).

### Custom Error Classes

```typescript
export class AppError extends Error {
  constructor(
    public code: string,
    public message: string,
    public statusCode: number,
    public details?: any,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(details: any) {
    super("VALIDATION_ERROR", "Validation failed", 400, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = "Authentication required") {
    super("UNAUTHORIZED", message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = "Insufficient permissions") {
    super("FORBIDDEN", message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super("NOT_FOUND", `${resource} not found`, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: any) {
    super("CONFLICT", message, 409, details);
  }
}

export class RateLimitError extends AppError {
  constructor(resetAt: number) {
    super("RATE_LIMIT_EXCEEDED", "Rate limit exceeded", 429, { resetAt });
  }
}
```

### Circuit Breaker Pattern

```typescript
class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state: "CLOSED" | "OPEN" | "HALF_OPEN" = "CLOSED";

  constructor(
    private threshold: number = 5,
    private timeout: number = 60000, // 1 minute
  ) {}

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === "OPEN") {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = "HALF_OPEN";
      } else {
        throw new ServiceUnavailableError("Circuit breaker is OPEN");
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    this.failures = 0;
    this.state = "CLOSED";
  }

  private onFailure() {
    this.failures++;
    this.lastFailureTime = Date.now();

    if (this.failures >= this.threshold) {
      this.state = "OPEN";
    }
  }
}

// Usage for external services
const paymentCircuitBreaker = new CircuitBreaker(5, 60000);

async function processPayment(data: any) {
  return await paymentCircuitBreaker.execute(async () => {
    return await stripeProvider.createIntent(data);
  });
}
```

## Testing Strategy

### Dual Testing Approach

The testing strategy combines unit tests for specific scenarios and property-based tests for comprehensive coverage.

#### Unit Testing

**Framework**: Bun's built-in test runner
**Coverage Target**: Minimum 80%

**Unit Test Structure:**

```typescript
// tests/unit/booking/booking.service.test.ts
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { BookingService } from "@/modules/booking/booking.service";

describe("BookingService", () => {
  let bookingService: BookingService;
  let mockPrisma: any;
  let mockRedis: any;

  beforeEach(() => {
    mockPrisma = {
      booking: {
        create: mock(() => Promise.resolve(mockBooking)),
        findUnique: mock(() => Promise.resolve(mockBooking)),
      },
    };

    mockRedis = {
      get: mock(() => Promise.resolve(null)),
      setex: mock(() => Promise.resolve("OK")),
    };

    bookingService = new BookingService(mockPrisma, mockRedis);
  });

  describe("createBooking", () => {
    it("should create a booking with valid data", async () => {
      const bookingData = {
        showtimeId: "showtime123",
        seatIds: ["A1", "A2"],
        userId: "user123",
      };

      const result = await bookingService.createBooking(bookingData);

      expect(result).toBeDefined();
      expect(result.status).toBe("PENDING");
      expect(mockPrisma.booking.create).toHaveBeenCalled();
    });

    it("should throw error when seats are already booked", async () => {
      mockPrisma.booking.findMany = mock(() => Promise.resolve([mockBooking]));

      await expect(bookingService.createBooking(bookingData)).rejects.toThrow(
        ConflictError,
      );
    });

    it("should handle booking expiration correctly", async () => {
      const booking = await bookingService.createBooking(bookingData);

      expect(booking.expiresAt).toBeInstanceOf(Date);
      expect(booking.expiresAt.getTime()).toBeGreaterThan(Date.now());
      expect(booking.expiresAt.getTime()).toBeLessThan(
        Date.now() + 11 * 60 * 1000,
      );
    });
  });

  describe("cancelBooking", () => {
    it("should allow cancellation more than 24 hours before showtime", async () => {
      const futureShowtime = new Date(Date.now() + 25 * 60 * 60 * 1000);
      mockPrisma.showtime.findUnique = mock(() =>
        Promise.resolve({ startTime: futureShowtime }),
      );

      const result = await bookingService.cancelBooking(
        "booking123",
        "user123",
      );

      expect(result.refundAmount).toBe(result.totalAmount); // 100% refund
    });

    it("should apply 50% refund between 2-24 hours before showtime", async () => {
      const futureShowtime = new Date(Date.now() + 12 * 60 * 60 * 1000);
      mockPrisma.showtime.findUnique = mock(() =>
        Promise.resolve({ startTime: futureShowtime }),
      );

      const result = await bookingService.cancelBooking(
        "booking123",
        "user123",
      );

      expect(result.refundAmount).toBe(result.totalAmount * 0.5);
    });

    it("should reject cancellation less than 2 hours before showtime", async () => {
      const futureShowtime = new Date(Date.now() + 1 * 60 * 60 * 1000);
      mockPrisma.showtime.findUnique = mock(() =>
        Promise.resolve({ startTime: futureShowtime }),
      );

      await expect(
        bookingService.cancelBooking("booking123", "user123"),
      ).rejects.toThrow(CancellationNotAllowedError);
    });
  });
});
```

#### Integration Testing

**Integration Test Structure:**

```typescript
// tests/integration/booking/booking.integration.test.ts
import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { app } from "@/app";

describe("Booking API Integration", () => {
  let authToken: string;
  let testShowtimeId: string;

  beforeAll(async () => {
    // Setup test database
    await setupTestDatabase();

    // Create test user and get auth token
    const response = await app.handle(
      new Request("http://localhost/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "test@example.com",
          password: "TestPass123!",
        }),
      }),
    );

    const data = await response.json();
    authToken = data.data.accessToken;

    // Create test showtime
    testShowtimeId = await createTestShowtime();
  });

  afterAll(async () => {
    await cleanupTestDatabase();
  });

  it("should complete full booking flow", async () => {
    // 1. Lock seats
    const lockResponse = await app.handle(
      new Request("http://localhost/api/v1/bookings/lock-seats", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          showtimeId: testShowtimeId,
          seatIds: ["A1", "A2"],
        }),
      }),
    );

    expect(lockResponse.status).toBe(200);
    const lockData = await lockResponse.json();
    expect(lockData.data.seats).toHaveLength(2);

    // 2. Create booking
    const bookingResponse = await app.handle(
      new Request("http://localhost/api/v1/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          showtimeId: testShowtimeId,
          seatIds: ["A1", "A2"],
        }),
      }),
    );

    expect(bookingResponse.status).toBe(201);
    const bookingData = await bookingResponse.json();
    expect(bookingData.data.status).toBe("PENDING");

    // 3. Simulate payment webhook
    // ... payment processing

    // 4. Verify booking confirmed
    // ... verification
  });
});
```

#### Property-Based Testing

**Framework**: fast-check (JavaScript property-based testing library)
**Configuration**: Minimum 100 iterations per test

Property-based tests will be written based on the correctness properties defined in the next section. Each property test will:

- Generate random valid inputs
- Execute the system under test
- Verify the property holds for all generated inputs
- Be tagged with the corresponding design property number

**Example Property Test Structure:**

```typescript
import { describe, it } from "bun:test";
import fc from "fast-check";

describe("Booking Properties", () => {
  it("Property 1: Seat lock prevents concurrent bookings", async () => {
    // Feature: cineplus-backend-architecture, Property 1: Seat lock prevents concurrent bookings
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          showtimeId: fc.string(),
          seatIds: fc.array(fc.string(), { minLength: 1, maxLength: 10 }),
          userId1: fc.string(),
          userId2: fc.string(),
        }),
        async ({ showtimeId, seatIds, userId1, userId2 }) => {
          // Setup
          await setupTestShowtime(showtimeId, seatIds);

          // User 1 locks seats
          const lock1 = await seatLockService.lockSeats(
            showtimeId,
            seatIds,
            userId1,
          );

          // User 2 attempts to lock same seats
          const lock2 = await seatLockService.lockSeats(
            showtimeId,
            seatIds,
            userId2,
          );

          // Property: Only one user should successfully lock the seats
          return lock1 === true && lock2 === false;
        },
      ),
      { numRuns: 100 },
    );
  });
});
```

### Test Data Management

**Fixtures and Factories:**

```typescript
// tests/fixtures/booking.fixture.ts
export const bookingFixture = {
  valid: {
    showtimeId: "507f1f77bcf86cd799439011",
    seatIds: ["A1", "A2"],
    userId: "507f1f77bcf86cd799439012",
  },
  expired: {
    // ... expired booking data
  },
};

// tests/factories/booking.factory.ts
export class BookingFactory {
  static create(overrides?: Partial<Booking>): Booking {
    return {
      id: faker.database.mongodbObjectId(),
      bookingReference: generateBookingReference(),
      userId: faker.database.mongodbObjectId(),
      showtimeId: faker.database.mongodbObjectId(),
      seats: [
        { seatId: "A1", row: "A", column: 1, type: "STANDARD", price: 12.5 },
      ],
      seatCount: 1,
      subtotal: 12.5,
      discount: 0,
      tax: 1.25,
      totalAmount: 13.75,
      status: "PENDING",
      paymentStatus: "PENDING",
      qrCode: faker.string.uuid(),
      createdAt: new Date(),
      updatedAt: new Date(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      ...overrides,
    };
  }

  static createMany(count: number, overrides?: Partial<Booking>): Booking[] {
    return Array.from({ length: count }, () => this.create(overrides));
  }
}
```

### Test Database Setup

```typescript
// tests/setup.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.TEST_DATABASE_URL,
    },
  },
});

export async function setupTestDatabase() {
  // Run migrations
  await prisma.$executeRaw`DROP DATABASE IF EXISTS test_cineplus`;
  await prisma.$executeRaw`CREATE DATABASE test_cineplus`;

  // Seed test data
  await seedTestData();
}

export async function cleanupTestDatabase() {
  await prisma.$executeRaw`DROP DATABASE test_cineplus`;
  await prisma.$disconnect();
}

async function seedTestData() {
  // Create test users
  await prisma.user.createMany({
    data: [
      {
        email: "test@example.com",
        password: await bcrypt.hash("TestPass123!", 12),
        name: "Test User",
        role: "CUSTOMER",
      },
      {
        email: "admin@example.com",
        password: await bcrypt.hash("AdminPass123!", 12),
        name: "Admin User",
        role: "ADMIN",
      },
    ],
  });

  // Create test movies, theaters, etc.
}
```

### Continuous Integration

```yaml
# .github/workflows/test.yml
name: Test Suite

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      mongodb:
        image: mongo:7
        ports:
          - 27017:27017
      redis:
        image: redis:7
        ports:
          - 6379:6379

    steps:
      - uses: actions/checkout@v3

      - name: Setup Bun
        uses: oven-sh/setup-bun@v1

      - name: Install dependencies
        run: bun install

      - name: Run linter
        run: bun run lint

      - name: Run unit tests
        run: bun test tests/unit

      - name: Run integration tests
        run: bun test tests/integration

      - name: Run property tests
        run: bun test tests/property

      - name: Generate coverage report
        run: bun test --coverage

      - name: Check coverage threshold
        run: |
          COVERAGE=$(bun test --coverage --json | jq '.coverage.total')
          if (( $(echo "$COVERAGE < 80" | bc -l) )); then
            echo "Coverage $COVERAGE% is below 80% threshold"
            exit 1
          fi
```

## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Property Reflection

After analyzing all acceptance criteria, I identified the following redundancies and consolidations:

**Redundancy Analysis:**

- Properties 1.1 and 1.2 (token expiration times) can be combined into a single property about token generation
- Properties 17.3, 17.4, and 17.5 (refund percentages) can be combined into one comprehensive refund calculation property
- Properties 12.3 and 12.4 (seat lock duration and storage) are related but test different aspects - keeping both
- Properties 13.1, 13.3, and 72.4 (atomicity) all test atomic operations but in different contexts - can be consolidated
- Properties 29.2 and 29.3 (rate limiting) test the same mechanism with different limits - can be combined
- Properties 65.1 and 65.2 (password validation) can be combined into comprehensive password validation property

**Consolidated Properties:**
The following properties have been consolidated to eliminate redundancy while maintaining comprehensive coverage:

- Token generation properties → Single property covering both access and refresh tokens
- Refund calculation properties → Single property covering all time-based refund percentages
- Atomic operation properties → Single property covering atomic seat locking and booking
- Rate limiting properties → Single property covering rate limits for different user types
- Password validation properties → Single property covering all password requirements

### Property 1: JWT Token Generation and Expiration

_For any_ valid user credentials, when authentication succeeds, the system should generate an access token with 15-minute expiration and a refresh token with 7-day expiration, and both tokens should be valid JWT tokens with correct claims.

**Validates: Requirements 1.1, 1.2**

### Property 2: Refresh Token Rotation

_For any_ valid refresh token, when used to obtain new tokens, the system should issue new access and refresh tokens and invalidate the previous refresh token, preventing reuse.

**Validates: Requirements 1.3, 1.4**

### Property 3: Account Lockout After Failed Attempts

_For any_ user account, when authentication fails 3 times within a 15-minute window, the system should lock the account for 30 minutes and reject all authentication attempts during the lockout period.

**Validates: Requirements 1.7**

### Property 4: Password Hashing with Bcrypt

_For any_ password, the system should hash it using bcrypt with cost factor 12, and the resulting hash should be verifiable against the original password.

**Validates: Requirements 1.8**

### Property 5: Role-Based Authorization

_For any_ protected action requiring a specific role, users without that role should receive a 403 Forbidden response, while users with the required role should be allowed to proceed.

**Validates: Requirements 2.2**

### Property 6: Comprehensive Password Validation

_For any_ password input, the system should enforce minimum 8 characters, at least one uppercase letter, one lowercase letter, one number, and one special character, rejecting passwords that don't meet all requirements.

**Validates: Requirements 65.1, 65.2**

### Property 7: Seat Lock Duration and Expiration

_For any_ seat selection, the system should create a lock with exactly 10-minute expiration stored in Redis, and after 10 minutes the lock should automatically expire and the seat should become available.

**Validates: Requirements 12.3, 12.4**

### Property 8: Seat Lock Prevents Concurrent Selection

_For any_ seat that has an active lock or confirmed booking, attempts by other users to select that seat should fail with a conflict error.

**Validates: Requirements 12.6**

### Property 9: Atomic Seat Locking and Booking

_For any_ multi-seat selection or booking operation, the system should acquire all locks atomically (all succeed or all fail), and when confirming a booking, should atomically release locks and create the booking record.

**Validates: Requirements 13.1, 13.3, 72.4**

### Property 10: Seat Lock Ownership Verification

_For any_ booking confirmation attempt, the system should verify the user owns the seat locks, and reject confirmation if locks are owned by another user or have expired.

**Validates: Requirements 13.2**

### Property 11: Double Booking Prevention

_For any_ booking confirmation attempt, if any of the selected seats are already booked, the system should reject the booking with a conflict error and not create a booking record.

**Validates: Requirements 13.4**

### Property 12: Booking State Transitions

_For any_ booking, the initial state should be PENDING, transition to CONFIRMED only after successful payment, transition to EXPIRED if not paid within 10 minutes, and transition to CANCELLED only from CONFIRMED state when cancellation is requested.

**Validates: Requirements 14.1, 14.2, 14.3**

### Property 13: Cancellation Time Window

_For any_ confirmed booking, cancellation should be allowed if more than 2 hours remain before showtime, and should be rejected with an error if less than 2 hours remain.

**Validates: Requirements 14.4**

### Property 14: Unique Booking References

_For any_ two confirmed bookings, their booking reference codes should be unique and different from each other.

**Validates: Requirements 14.7**

### Property 15: Payment Intent Expiration

_For any_ payment intent created, it should have a 10-minute expiration time, and payment attempts after expiration should fail.

**Validates: Requirements 16.3**

### Property 16: Payment Idempotency

_For any_ payment request with an idempotency key, multiple requests with the same key should return the same result without creating duplicate charges.

**Validates: Requirements 16.7**

### Property 17: Time-Based Refund Calculation

_For any_ booking cancellation, the refund amount should be 100% of total if cancelled more than 24 hours before showtime, 50% if cancelled between 2-24 hours before showtime, and 0% if cancelled less than 2 hours before showtime.

**Validates: Requirements 17.3, 17.4, 17.5**

### Property 18: Rate Limiting by User Type

_For any_ client making requests, the system should enforce rate limits of 100 requests per 15 minutes for unauthenticated requests (by IP), 1000 requests per 15 minutes for authenticated users, and return 429 status when limits are exceeded.

**Validates: Requirements 29.2, 29.3**

### Property 19: Request Payload Validation

_For any_ API request with invalid payload data, the system should reject the request with 400 status and detailed validation errors before processing the request.

**Validates: Requirements 30.1**

### Property 20: Cache TTL Enforcement

_For any_ cached data, it should be retrievable from cache within its TTL period (1 hour for movies, 6 hours for theaters, 5 minutes for showtimes), and should be expired or refreshed after the TTL period.

**Validates: Requirements 34.1**

### Property 21: Cache Invalidation on Updates

_For any_ data update operation (create, update, delete), the system should invalidate related cache entries immediately, ensuring subsequent reads fetch fresh data.

**Validates: Requirements 34.6**

### Property 22: Unique Constraint Enforcement

_For any_ two entities with unique constraints (email addresses, booking references), the system should prevent creating duplicates and return a conflict error when uniqueness is violated.

**Validates: Requirements 50.4**

### Property 23: Distributed Lock Atomicity

_For any_ concurrent attempts to acquire the same lock using Redis SET NX EX, only one attempt should succeed and others should fail, ensuring mutual exclusion.

**Validates: Requirements 53.2**

### Property 24: Seat Lock Extension on Activity

_For any_ seat lock where the user is actively interacting (e.g., proceeding to payment), the lock expiration should be extended, preventing premature expiration during active sessions.

**Validates: Requirements 53.4**

### Property 25: Lock Release on Booking Completion

_For any_ booking that is confirmed or cancelled, all associated seat locks should be released immediately, making the seats available for other users.

**Validates: Requirements 53.5**

### Property 26: Promotional Code Validation

_For any_ promotional code application, the system should verify the code is active, not expired, and meets minimum booking amount requirements, rejecting invalid codes with appropriate errors.

**Validates: Requirements 69.2**

### Property 27: Single Promotional Code Per Booking

_For any_ booking attempt with multiple promotional codes, the system should apply only one code and reject the request if multiple codes are provided.

**Validates: Requirements 69.7**

### Property 28: Loyalty Points Calculation

_For any_ confirmed booking, the loyalty points earned should equal the total amount spent in dollars (rounded to nearest integer), and points should be added to the user's balance.

**Validates: Requirements 70.2**

### Property 29: Maximum Seats Per Booking

_For any_ booking attempt with more than 10 seats, the system should reject the request with a validation error.

**Validates: Requirements 72.2**

### Property 30: SQL Injection Prevention

_For any_ input containing SQL injection patterns (e.g., `'; DROP TABLE--`), the system should safely handle the input through parameterized queries or ORM, preventing execution of malicious SQL.

**Validates: Requirements 104.6**

### Property 31: XSS Prevention

_For any_ user input containing XSS patterns (e.g., `<script>alert('xss')</script>`), the system should sanitize the input before storage and output, preventing script execution.

**Validates: Requirements 104.7**
