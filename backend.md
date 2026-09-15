Here's a comprehensive prompt for building a senior-level movie booking server architecture:

## **Movie Booking Server Architecture - Senior Level Requirements**

### **Project Context**
Build a production-ready movie booking server for **CinePlus** - a React/Vite frontend application. The backend must be enterprise-grade with focus on performance, scalability, and maintainability.

### **Core Tech Stack (Non-Negotiable)**
- **Runtime**: Bun + ElysiaJS
- **Database**: MongoDB with Prisma ORM
- **Cache**: Redis (for session management, rate limiting, and caching)
- **Authentication**: JWT + Refresh Token rotation
- **Real-time**: WebSockets for seat availability

### **Required Features & Modules**

#### **1. Authentication & Authorization**
- JWT-based auth with refresh token rotation
- Role-based access control (Admin, Theater Owner, Customer)
- Social login (Google, Facebook) integration
- Email verification & password reset flows
- Session management with Redis

#### **2. Movie Management**
- CRUD operations for movies
- Movie metadata (trailers, posters, ratings, genres, cast)
- Movie scheduling with showtimes
- Advanced filtering and search (ElasticSearch consideration?)
- Movie recommendations engine

#### **3. Theater & Screen Management**
- Theater CRUD with location data (geospatial queries)
- Screen/screen layout management
- Seat mapping (VIP, Premium, Standard)
- Dynamic pricing based on seat type, time, and demand

#### **4. Booking System**
- Real-time seat selection with WebSocket locks
- Concurrent booking prevention
- Booking states (pending, confirmed, cancelled, expired)
- Payment integration (Stripe/RazorPay)
- Booking history and invoices
- Cancellation and refund policies

#### **5. Showtime & Scheduling**
- Dynamic showtime creation
- Bulk scheduling operations
- Holiday and special event pricing
- Capacity management

#### **6. Admin Panel (Backend APIs)**
- Dashboard analytics (bookings, revenue, occupancy)
- User management
- Content moderation
- Financial reporting
- System health monitoring

#### **7. Payment Integration**
- Multiple payment methods
- Payment webhook handling
- Failed payment recovery
- Refund processing
- Transaction logging

#### **8. Notification System**
- Email notifications (Nodemailer/SendGrid)
- SMS notifications (Twilio)
- In-app notifications
- Push notifications (FCM/APNS)

#### **9. Search & Discovery**
- Advanced search with filters
- Personalized recommendations
- Trending movies
- Nearby theaters (geolocation)

### **Architecture Requirements**

#### **Project Structure**
```
src/
├── config/          # Configuration files
├── constants/       # App constants
├── decorators/      # Custom decorators
├── middleware/      # Custom middleware
├── plugins/         # Elysia plugins
├── schemas/         # Zod validation schemas
├── services/        # Business logic
├── controllers/     # Route handlers
├── repositories/    # Data access layer
├── utils/           # Helper functions
├── types/           # TypeScript definitions
├── sockets/         # WebSocket handlers
├── jobs/            # Background jobs
└── tests/           # Test files
```

#### **Key Technical Requirements**
- **Validation**: Zod integration with Elysia
- **Error Handling**: Global error handling with custom error types
- **Logging**: Structured logging with Winston/Pino
- **Rate Limiting**: Redis-based rate limiting per user/IP
- **Security**: Helmet.js equivalent, CORS, input sanitization
- **File Upload**: S3/Cloudinary integration for media
- **Background Jobs**: BullMQ/Agenda for async tasks
- **API Documentation**: Swagger/OpenAPI generation
- **Testing**: Unit, integration, and e2e tests

#### **Database Schema Considerations**
- Optimized for read-heavy operations
- Proper indexing strategy
- Data aggregation pipelines
- Soft deletes where applicable
- Audit logging for critical operations

#### **Performance Optimizations**
- Redis caching for frequently accessed data
- Database connection pooling
- Query optimization and indexing
- Response compression
- CDN for static assets

### **Questions for Additional Tech Stack Input**

1. **Search Enhancement**: Should I integrate ElasticSearch/Algolia for advanced search capabilities?
2. **Monitoring**: Do you want APM tools (New Relic, Datadog) or just logging?
3. **Message Queue**: Should I add RabbitMQ/Kafka for event-driven architecture?
4. **File Storage**: AWS S3, Cloudinary, or local storage with CDN?
5. **Email Service**: SendGrid, AWS SES, or Nodemailer with SMTP?
6. **SMS Service**: Twilio, AWS SNS, or other provider?
7. **Analytics**: Mixpanel/Amplitude integration or custom analytics?
8. **Real-time Analytics**: Consider ClickHouse for analytics dashboard?
9. **Microservices**: Should any modules be separated into microservices?
10. **API Gateway**: Need Kong/Tyk or Elysia routing sufficient?

### **Deliverables Expected**
1. Complete ElysiaJS server implementation
2. Prisma schema with relationships
3. Redis integration patterns
4. WebSocket implementation for real-time features
5. Admin API endpoints
6. Authentication flow
7. Payment webhook handlers
8. Background job processors
9. Comprehensive test suite
10. API documentation
11. Docker configuration (optional, not DevOps focus)
12. Environment configuration management

### **Special Considerations**
- Handle high concurrency for popular movie bookings
- Prevent double bookings with atomic operations
- GDPR compliance for user data
- Multi-language support (i18n)
- Timezone handling for showtimes
- Audit trails for admin actions

**Please specify if you want to add/modify any technologies from the questions above, and confirm if the architecture meets CinePlus requirements.**