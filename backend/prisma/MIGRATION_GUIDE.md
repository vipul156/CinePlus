# Database Migration Guide

## Overview

CinePlus Backend uses **Prisma with MongoDB**, which has a different migration approach compared to SQL databases. MongoDB with Prisma uses **introspection and push-based schema updates** rather than traditional migration files.

## Migration Strategy for MongoDB

### Why No Traditional Migrations?

MongoDB is a schema-less database, and Prisma's migration system (`prisma migrate`) is designed for SQL databases. For MongoDB, Prisma provides:

1. **`prisma db push`** - Pushes schema changes directly to the database
2. **`prisma generate`** - Generates the Prisma Client based on the schema

### Initial Setup

#### 1. Generate Prisma Client

```bash
bun run db:generate
```

This generates the TypeScript types and Prisma Client based on `schema.prisma`.

#### 2. Push Schema to Database

```bash
bun run db:push
```

This command:

- Reads your `schema.prisma` file
- Compares it with the current database state
- Applies necessary changes to MongoDB
- Creates collections and indexes as defined in the schema

**Note:** Unlike SQL migrations, this doesn't create migration files. Changes are applied directly.

#### 3. Seed the Database

```bash
bun run db:seed
```

This populates the database with sample data for development and testing.

## Development Workflow

### Making Schema Changes

1. **Edit `prisma/schema.prisma`**
   - Add/modify models, fields, indexes, etc.

2. **Push Changes to Database**

   ```bash
   bun run db:push
   ```

3. **Regenerate Prisma Client**

   ```bash
   bun run db:generate
   ```

   Or use the combined command:

   ```bash
   bun run db:push && bun run db:generate
   ```

### Schema Change Best Practices

#### ✅ Safe Changes (Can be pushed directly)

- Adding new models
- Adding new optional fields
- Adding indexes
- Modifying field types (with caution)
- Adding enums

#### ⚠️ Breaking Changes (Require careful handling)

- Removing fields (data loss)
- Renaming fields (appears as delete + add)
- Changing field types (potential data loss)
- Making optional fields required

### Handling Breaking Changes

For breaking changes, follow this process:

1. **Backup the database**

   ```bash
   mongodump --uri="mongodb://localhost:27017/cineplus" --out=./backup
   ```

2. **Create a migration script** (manual)
   - Write a Node.js/Bun script to transform existing data
   - Place in `prisma/migrations/manual/`

3. **Apply schema changes**

   ```bash
   bun run db:push
   ```

4. **Run data migration script**
   ```bash
   bun run prisma/migrations/manual/your-migration.ts
   ```

## Environment-Specific Migrations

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

**⚠️ CRITICAL: Always backup before pushing to production**

```bash
# 1. Backup
mongodump --uri="$PRODUCTION_DATABASE_URL" --out=./backup-$(date +%Y%m%d)

# 2. Test in staging first
# Verify all changes work correctly

# 3. Push to production
bun run db:push

# 4. Verify
bun run db:generate
```

## Schema Versioning

Since MongoDB doesn't have traditional migration files, we track schema changes through:

1. **Git History** - All changes to `schema.prisma` are version controlled
2. **Changelog** - Maintain `SCHEMA_CHANGELOG.md` for major changes
3. **Backup Strategy** - Regular database backups before schema changes

## Rollback Strategy

### Rolling Back Schema Changes

1. **Restore from backup**

   ```bash
   mongorestore --uri="mongodb://localhost:27017/cineplus" ./backup
   ```

2. **Revert schema.prisma**

   ```bash
   git checkout HEAD~1 prisma/schema.prisma
   ```

3. **Push reverted schema**
   ```bash
   bun run db:push
   bun run db:generate
   ```

## Indexes

Indexes are defined in the schema using `@@index` directives. When you run `db push`, Prisma automatically:

- Creates missing indexes
- Removes indexes no longer in the schema
- Updates changed indexes

Example:

```prisma
model User {
  id    String @id @default(auto()) @map("_id") @db.ObjectId
  email String @unique
  name  String

  @@index([email])
  @@index([name])
}
```

## Common Commands

```bash
# Generate Prisma Client
bun run db:generate

# Push schema to database
bun run db:push

# Seed database
bun run db:seed

# Reset database (drop all data and reseed)
bun run db:push --force-reset && bun run db:seed

# Validate schema
bunx prisma validate

# Format schema
bunx prisma format

# Open Prisma Studio (database GUI)
bunx prisma studio
```

## Troubleshooting

### Schema Push Fails

**Issue:** `db push` fails with validation errors

**Solution:**

1. Check schema syntax: `bunx prisma validate`
2. Ensure MongoDB is running
3. Verify DATABASE_URL in `.env`
4. Check for conflicting indexes or constraints

### Data Loss Warning

**Issue:** Prisma warns about potential data loss

**Solution:**

1. Review the warning carefully
2. Backup the database
3. If acceptable, proceed with `--accept-data-loss` flag:
   ```bash
   bunx prisma db push --accept-data-loss
   ```

### Client Out of Sync

**Issue:** TypeScript errors about missing types

**Solution:**

```bash
bun run db:generate
```

## References

- [Prisma MongoDB Documentation](https://www.prisma.io/docs/concepts/database-connectors/mongodb)
- [Prisma Schema Reference](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference)
- [MongoDB Best Practices](https://www.mongodb.com/docs/manual/administration/production-notes/)
