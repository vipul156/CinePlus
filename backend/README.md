# CinePlus Backend

Enterprise-grade movie booking platform backend built with Bun, ElysiaJS, MongoDB, and Redis.

## Features

- 🎬 Movie catalog management with search and recommendations
- 🎫 Real-time seat selection and booking
- 💳 Payment processing (Stripe, RazorPay)
- 🔐 JWT authentication with OAuth2 support
- 📧 Multi-channel notifications (Email, SMS, Push)
- 🏢 Theater and showtime management
- 📊 Admin dashboard with analytics
- ⚡ High-performance caching with Redis
- 🔒 Role-based access control
- 📱 WebSocket support for real-time updates

## Tech Stack

- **Runtime**: Bun
- **Framework**: ElysiaJS
- **Database**: MongoDB
- **Cache**: Redis
- **ORM**: Prisma
- **Validation**: Zod
- **Authentication**: JWT
- **Job Queue**: BullMQ

## Prerequisites

- Bun >= 1.0.0
- MongoDB >= 6.0
- Redis >= 7.0

## Installation

```bash
# Install dependencies
bun install

# Copy environment variables
cp .env.example .env

# Configure your environment variables in .env

# Generate Prisma client
bun run db:generate

# Push database schema
bun run db:push
```

## Development

```bash
# Start development server with hot reload
bun run dev

# Run linting
bun run lint

# Format code
bun run format

# Run tests
bun run test
```

## Production

```bash
# Build for production
bun run build

# Start production server
bun run start
```

## API Documentation

Once the server is running, visit:

- Swagger UI: http://localhost:3000/swagger
- Health Check: http://localhost:3000/health

## Project Structure

```
src/
├── config/          # Configuration files
├── modules/         # Feature modules
│   ├── auth/
│   ├── booking/
│   ├── movie/
│   ├── theater/
│   ├── payment/
│   ├── notification/
│   └── admin/
├── common/          # Shared utilities
│   ├── middleware/
│   ├── guards/
│   └── utils/
├── database/        # Database layer
├── cache/           # Cache layer
├── jobs/            # Background jobs
├── websocket/       # WebSocket server
└── integrations/    # External services
```

## Environment Variables

See `.env.example` for all required environment variables.

## License

MIT
