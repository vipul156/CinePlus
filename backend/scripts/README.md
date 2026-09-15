# Development Scripts

This directory contains utility scripts to help with development and database setup.

## MongoDB Replica Set Setup

MongoDB replica sets are required for:

- Transaction support (used by Prisma for certain operations)
- Production-like development environment
- Testing distributed database features

### Why Replica Set?

The seed script uses `deleteMany()` operations which require transactions in MongoDB. Transactions are only available when MongoDB is running as a replica set.

### Setup Instructions

#### Linux/macOS

```bash
# Make the script executable
chmod +x scripts/setup-mongodb-replica.sh

# Run the script
./scripts/setup-mongodb-replica.sh
```

#### Windows (PowerShell)

```powershell
# Run the script
.\scripts\setup-mongodb-replica.ps1
```

### What the Script Does

1. Checks if MongoDB is installed
2. Creates a local data directory (`mongodb-data/`)
3. Starts MongoDB as a single-node replica set named `rs0`
4. Initializes the replica set
5. Provides the connection string for your `.env` file

### After Setup

Update your `.env` file with the replica set connection string:

```env
DATABASE_URL="mongodb://localhost:27017/cineplus?replicaSet=rs0"
```

Then run the database setup:

```bash
bun run db:generate
bun run db:push
bun run db:seed
```

### Managing MongoDB

**Check Status:**

```bash
mongosh --eval "rs.status()"
```

**Stop MongoDB:**

```bash
# Linux/macOS
kill <PID>  # PID shown in script output

# Windows
Stop-Process -Id <PID>  # PID shown in script output
```

**Restart MongoDB:**

```bash
# Linux/macOS
mongod --replSet rs0 --dbpath ./mongodb-data --port 27017 --bind_ip localhost

# Windows
mongod --replSet rs0 --dbpath .\mongodb-data --port 27017 --bind_ip localhost
```

### Alternative: Docker Compose

If you prefer using Docker, create a `docker-compose.yml`:

```yaml
version: "3.8"

services:
  mongodb:
    image: mongo:7
    container_name: cineplus-mongodb
    command: mongod --replSet rs0
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
    environment:
      MONGO_INITDB_DATABASE: cineplus
    healthcheck:
      test: echo "try { rs.status() } catch (err) { rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]}) }" | mongosh --port 27017 --quiet
      interval: 5s
      timeout: 30s
      start_period: 0s
      retries: 30

  redis:
    image: redis:7-alpine
    container_name: cineplus-redis
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

volumes:
  mongodb_data:
  redis_data:
```

Then run:

```bash
docker-compose up -d
```

### Troubleshooting

**Issue: "MongoDB is already running"**

Solution: Stop the existing MongoDB instance first

```bash
# Linux
sudo systemctl stop mongod

# macOS
brew services stop mongodb-community

# Windows
Stop-Process -Name mongod
```

**Issue: "Port 27017 is already in use"**

Solution: Either stop the process using that port or change the port in the script

**Issue: "rs.initiate() failed"**

Solution:

1. Ensure MongoDB started successfully
2. Check MongoDB logs for errors
3. Try running the initiate command manually:
   ```bash
   mongosh --eval "rs.initiate()"
   ```

**Issue: Seed script still fails with P2031 error**

Solution: Verify the connection string includes `?replicaSet=rs0`:

```env
DATABASE_URL="mongodb://localhost:27017/cineplus?replicaSet=rs0"
```

## Future Scripts

Additional scripts will be added here for:

- Database backup and restore
- Migration helpers
- Test data generation
- Performance testing
- Deployment automation
