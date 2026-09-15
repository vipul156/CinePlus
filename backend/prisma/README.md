# Prisma Database Management

This directory contains all database-related files for the CinePlus Backend.

## Files

- **`schema.prisma`** - The main Prisma schema defining all models, enums, and relationships
- **`seed.ts`** - Database seeding script with comprehensive sample data
- **`MIGRATION_GUIDE.md`** - Detailed guide on managing schema changes with MongoDB
- **`SCHEMA_CHANGELOG.md`** - Version history of all schema changes

## Quick Start

### Prerequisites

**MongoDB Setup:**

For development, you can use MongoDB in standalone mode. However, for production or if you need transaction support (for the seed script's cleanup operations), you should configure MongoDB as a replica set.

**Option 1: Standalone MongoDB (Development)**

```bash
# Start MongoDB normally
mongod --dbpath /path/to/data
```

**Option 2: MongoDB Replica Set (Recommended for Production)**

```bash
# Start MongoDB as a single-node replica set
mongod --replSet rs0 --dbpath /path/to/data

# In mongo shell, initialize the replica set
mongosh
> rs.initiate()
```

### 1. Setup Database

Ensure MongoDB is running locally or configure your connection string in `.env`:

```env
DATABASE_URL="mongodb://localhost:27017/cineplus"
```

### 2. Generate Prisma Client

```bash
bun run db:generate
```

This generates TypeScript types and the Prisma Client based on the schema.

### 3. Push Schema to Database

```bash
bun run db:push
```

This creates all collections and indexes in MongoDB.

### 4. Seed the Database

```bash
bun run db:seed
```

This populates the database with sample data for development.

## Sample Data

The seed script creates:

### Users (5 total)

- **Admin**: admin@cineplus.com / Password123!
- **Theater Owner**: owner@cineplus.com / Password123!
- **Customer 1**: john.doe@example.com / Password123!
- **Customer 2**: jane.smith@example.com / Password123!
- **Customer 3**: bob.wilson@example.com / Password123!

### Movies (5 total)

1. **The Quantum Paradox** - Sci-Fi Thriller (142 min, PG-13)
2. **Laughter Therapy** - Comedy Drama (108 min, PG)
3. **Shadow of the Dragon** - Fantasy Action (156 min, PG-13)
4. **Midnight in Paris Redux** - Romance Drama (95 min, R)
5. **The Last Detective** - Crime Thriller (128 min, R)

### Theaters (2 total)

1. **CinePlus Downtown** - New York, NY (3 screens)
2. **CinePlus Westside** - Los Angeles, CA (2 screens)

### Screens (5 total)

- Downtown Screen 1: IMAX (150 seats)
- Downtown Screen 2: 3D (120 seats)
- Downtown Screen 3: 2D (100 seats)
- Westside Screen 1: Dolby (180 seats)
- Westside Screen 2: 2D (90 seats)

### Showtimes (16 total)

Multiple showtimes across today and tomorrow for all movies

### Bookings (3 confirmed)

Sample bookings with different seat types and payment methods

### Additional Data

- 4 movie reviews
- 3 promo codes (WELCOME10, WEEKEND20, FLAT5)
- 3 in-app notifications
- 3 loyalty points transactions
- 4 system configuration entries

## Common Tasks

### Reset Database

To completely reset the database and reseed:

```bash
bun run db:push --force-reset && bun run db:seed
```

**⚠️ Warning:** This will delete all existing data!

### View Database

Open Prisma Studio to browse and edit data:

```bash
bunx prisma studio
```

This opens a web interface at `http://localhost:5555`

### Validate Schema

Check if your schema is valid:

```bash
bunx prisma validate
```

### Format Schema

Auto-format the schema file:

```bash
bunx prisma format
```

## Schema Management

### Making Changes

1. Edit `schema.prisma`
2. Run `bun run db:push` to apply changes
3. Run `bun run db:generate` to update Prisma Client
4. Update seed script if needed

### Important Notes

- **MongoDB doesn't use traditional migrations** - Changes are pushed directly
- **Always backup production data** before schema changes
- **Test in staging first** before applying to production
- **Document breaking changes** in SCHEMA_CHANGELOG.md

See `MIGRATION_GUIDE.md` for detailed information.

## Troubleshooting

### Connection Issues

**Problem:** Can't connect to MongoDB

**Solutions:**

1. Ensure MongoDB is running: `mongod --version`
2. Check DATABASE_URL in `.env`
3. Verify MongoDB is listening on the correct port
4. Check firewall settings

### Seed Script Fails

**Problem:** Seeding fails with duplicate key errors

**Solution:**

```bash
# Reset and reseed
bun run db:push --force-reset && bun run db:seed
```

### Type Errors

**Problem:** TypeScript complains about missing types

**Solution:**

```bash
bun run db:generate
```

### Schema Validation Errors

**Problem:** Schema push fails with validation errors

**Solutions:**

1. Run `bunx prisma validate` to see specific errors
2. Check for syntax errors in `schema.prisma`
3. Ensure all relations are properly defined
4. Verify enum values are used correctly

## Environment-Specific Setup

### Development

```bash
# .env.development
DATABASE_URL="mongodb://localhost:27017/cineplus_dev"

bun run db:push
bun run db:seed
```

### Staging

```bash
# .env.staging
DATABASE_URL="mongodb://staging-host:27017/cineplus_staging"

bun run db:push
# Optionally seed with production-like data
```

### Production

```bash
# .env.production
DATABASE_URL="mongodb://production-host:27017/cineplus"

# Always backup first!
mongodump --uri="$DATABASE_URL" --out=./backup-$(date +%Y%m%d)

bun run db:push
# Do NOT seed in production
```

## Resources

- [Prisma Documentation](https://www.prisma.io/docs)
- [Prisma MongoDB Guide](https://www.prisma.io/docs/concepts/database-connectors/mongodb)
- [MongoDB Documentation](https://www.mongodb.com/docs/)
- [Bun Documentation](https://bun.sh/docs)

## Support

For issues or questions:

1. Check `MIGRATION_GUIDE.md` for detailed procedures
2. Review `SCHEMA_CHANGELOG.md` for schema history
3. Consult Prisma documentation
4. Contact the development team
