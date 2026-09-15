# Schema Changelog

This document tracks all significant changes to the Prisma schema for the CinePlus Backend.

## Version 1.0.0 - Initial Schema (2024-12-XX)

### Overview

Initial database schema for CinePlus movie booking platform with comprehensive support for:

- User management and authentication
- Movie catalog and reviews
- Theater and screen management
- Showtime scheduling
- Booking and payment processing
- Notifications and loyalty programs
- Audit logging and security

### Models Created

#### User Management

- **User** - Core user model with role-based access (Customer, Theater Owner, Admin)
  - Email/password authentication
  - Social auth support (Google, Facebook)
  - Loyalty points system
  - Account security (lockout, password history)
  - Soft delete support
- **Session** - JWT refresh token sessions with expiration tracking
- **DeviceToken** - Push notification device tokens (iOS, Android, Web)

#### Movie Catalog

- **Movie** - Movie information with metadata
  - Title, description, duration, genres, rating
  - Multiple poster images and trailer URLs
  - Cast and crew information
  - Average rating and trending score
  - Soft delete support
- **Review** - User reviews and ratings for movies
  - 1-5 star rating system
  - Content moderation flags

#### Theater & Showtime

- **Theater** - Theater locations with geospatial data
  - Address and coordinates (latitude/longitude)
  - Amenities (parking, food court, accessibility)
  - Timezone support
- **Screen** - Theater screens with seat layouts
  - Screen types (2D, 3D, IMAX, Dolby)
  - Configurable seat layouts with pricing tiers
  - Seat types: Standard, Premium, VIP
- **Showtime** - Movie screenings
  - Start/end times with buffer
  - Dynamic pricing rules
  - Real-time seat availability tracking
  - Status: Active, Cancelled, Completed

#### Booking & Payment

- **Booking** - Ticket bookings
  - Booking reference and QR code
  - Seat selection with pricing
  - Promo codes and loyalty points
  - Status: Pending, Confirmed, Cancelled, Expired
  - Cancellation and refund tracking
- **Payment** - Payment transactions
  - Multi-provider support (Stripe, RazorPay)
  - Payment method tracking
  - Refund support
- **Transaction** - Detailed transaction log
  - Idempotency key support
  - Payment and refund tracking
- **Invoice** - Booking invoices with PDF generation
- **PromoCode** - Promotional discount codes
- **GiftCard** - Gift card system
- **PointsTransaction** - Loyalty points transaction log

#### Notifications

- **InAppNotification** - In-app notifications
  - Types: Booking, Payment, Promotional, System
  - Read/unread tracking
- **EmailLog** - Email delivery tracking
- **SMSLog** - SMS delivery tracking

#### Waitlist & Audit

- **Waitlist** - Showtime waitlist for sold-out shows
- **AuditLog** - System audit trail for compliance
- **SecurityEvent** - Security event logging
- **SystemConfig** - System-wide configuration

### Indexes Created

#### Performance Indexes

- User: email, role, createdAt, isActive+isSuspended
- Session: userId, refreshToken, expiresAt
- Movie: title, releaseDate, genres, languages, trendingScore
- Review: movieId, userId, rating
- Theater: ownerId, city, latitude+longitude (geospatial)
- Screen: theaterId
- Showtime: movieId, screenId, startTime, status, composite indexes
- Booking: userId, showtimeId, status, createdAt, expiresAt, composite indexes
- Payment: status, createdAt
- Transaction: bookingId, status, createdAt
- Notification: userId, isRead, createdAt, composite indexes
- AuditLog: userId, action, entityType, createdAt, composite indexes

### Enums Defined

- **UserRole**: CUSTOMER, THEATER_OWNER, ADMIN
- **ShowtimeStatus**: ACTIVE, CANCELLED, COMPLETED
- **BookingStatus**: PENDING, CONFIRMED, CANCELLED, EXPIRED
- **PaymentStatus**: PENDING, PROCESSING, COMPLETED, FAILED, REFUNDED
- **RefundStatus**: PENDING, PROCESSING, COMPLETED, FAILED
- **PaymentProvider**: STRIPE, RAZORPAY
- **TransactionType**: PAYMENT, REFUND
- **NotificationType**: BOOKING, PAYMENT, PROMOTIONAL, SYSTEM

### Relationships

- User → Bookings (one-to-many)
- User → Reviews (one-to-many)
- User → Notifications (one-to-many)
- User → Sessions (one-to-many)
- User → Theaters (one-to-many, for theater owners)
- User → DeviceTokens (one-to-many)
- User → PointsTransactions (one-to-many)
- Movie → Showtimes (one-to-many)
- Movie → Reviews (one-to-many)
- Theater → Screens (one-to-many)
- Screen → Showtimes (one-to-many)
- Showtime → Bookings (one-to-many)
- Showtime → Waitlist (one-to-many)
- Booking → Payment (one-to-one)
- Booking → Transactions (one-to-many)
- Booking → Invoice (one-to-one)

### Data Types

- **ObjectId**: MongoDB native ObjectId for all primary keys
- **String**: Text fields with appropriate lengths
- **Int**: Numeric fields (counts, points, ratings)
- **Float**: Decimal fields (prices, coordinates, ratings)
- **Boolean**: Flags and status indicators
- **DateTime**: Timestamps with timezone support
- **Json**: Flexible structured data (amenities, pricing rules, metadata)
- **String[]**: Arrays for genres, languages, URLs
- **Json[]**: Arrays of structured objects (seats, cast, crew)

### Validation Rules

- Email: Unique constraint
- Booking Reference: Unique constraint
- QR Code: Unique constraint
- Transaction ID: Unique constraint
- Refresh Token: Unique constraint
- Device Token: Unique constraint
- Invoice Number: Unique constraint
- Promo Code: Unique constraint
- Gift Card Code: Unique constraint
- Screen Number: Unique per theater
- Movie + User: Unique for reviews (one review per user per movie)

### Cascade Behaviors

- User deletion → Cascade to Sessions, DeviceTokens, Notifications
- Theater deletion → Cascade to Screens
- Screen deletion → No cascade (protected by showtimes)
- Movie deletion → Cascade to Reviews
- Booking deletion → No cascade (audit trail preservation)

### Default Values

- User role: CUSTOMER
- User loyalty points: 0
- User notification preferences: Required (no default)
- Movie ratings: 0.0
- Movie trending score: 0.0
- Showtime status: ACTIVE
- Booking status: PENDING
- Payment status: PENDING
- Timestamps: Auto-generated (createdAt, updatedAt)

### Breaking Changes

None (initial schema)

### Migration Notes

- This is the initial schema for MongoDB
- Use `prisma db push` to apply schema to database
- Use `prisma generate` to generate Prisma Client
- Run `bun run db:seed` to populate with sample data

### Sample Data Included

The seed script (`prisma/seed.ts`) includes:

- 5 users (1 admin, 1 theater owner, 3 customers)
- 5 movies across different genres
- 2 theaters with 5 screens total
- 16 showtimes across multiple days
- 4 movie reviews
- 3 confirmed bookings with payments
- 3 promo codes
- 3 in-app notifications
- 3 loyalty points transactions
- 4 system configuration entries

### Known Limitations

- MongoDB doesn't support traditional SQL migrations
- Schema changes require manual data migration scripts for breaking changes
- Geospatial queries require MongoDB 2dsphere index (automatically created)
- Full-text search requires MongoDB text indexes (to be added in future)

---

## Future Changes

Document all future schema changes below with:

- Version number
- Date
- Description of changes
- Breaking changes (if any)
- Migration steps
- Rollback procedure
