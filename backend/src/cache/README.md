# Cache Service

This module provides Redis-based caching functionality for the CinePlus backend application.

## Overview

The cache service implements a robust caching layer with the following features:

- **Connection Pooling**: Efficient Redis connection management with automatic reconnection
- **Retry Strategy**: Exponential backoff retry mechanism for failed connections
- **Graceful Degradation**: Application continues to work even when Redis is unavailable
- **Cache Key Patterns**: Organized key structure for different data types
- **TTL Management**: Configurable time-to-live values for different cache types

## Architecture

### Components

1. **RedisService** (`redis.service.ts`)
   - Singleton service for Redis connection management
   - Separate instances for general operations and pub/sub
   - Health check functionality
   - Graceful connection handling

2. **CacheService** (`cache.service.ts`)
   - High-level caching operations (get, set, delete, invalidate)
   - Cache-aside pattern implementation with `getOrSet`
   - Graceful degradation when Redis is unavailable
   - Cache statistics and monitoring

3. **Cache Configuration** (`../config/redis.ts`)
   - Connection pooling settings
   - Retry strategy with exponential backoff
   - Timeout configurations

## Usage

### Basic Operations

```typescript
import { cacheService, CacheKeys, CacheTTL } from "@/cache";

// Set a value
await cacheService.set(CacheKeys.movie("123"), movieData, CacheTTL.MOVIE);

// Get a value
const movie = await cacheService.get<Movie>(CacheKeys.movie("123"));

// Delete a value
await cacheService.delete(CacheKeys.movie("123"));

// Invalidate pattern
await cacheService.invalidate("cache:movie:*");
```

### Cache-Aside Pattern

```typescript
// Automatically fetch and cache if not present
const movie = await cacheService.getOrSet(
  CacheKeys.movie("123"),
  async () => {
    // Fetch from database
    return await prisma.movie.findUnique({ where: { id: "123" } });
  },
  CacheTTL.MOVIE
);
```

### Cache Key Patterns

The service provides predefined cache key patterns for consistency:

```typescript
CacheKeys.movie(movieId); // cache:movie:{id}
CacheKeys.theater(theaterId); // cache:theater:{id}
CacheKeys.showtime(showtimeId); // cache:showtime:{id}
CacheKeys.search(queryHash); // cache:search:{hash}
CacheKeys.trending(); // cache:trending:movies
CacheKeys.recommendations(userId); // cache:recommendations:{userId}
CacheKeys.analytics(dateRange); // cache:analytics:{range}
CacheKeys.invoice(bookingId); // cache:invoice:{id}
CacheKeys.userProfile(userId); // cache:user:profile:{id}
```

### TTL Values

Predefined TTL values based on requirements:

```typescript
CacheTTL.MOVIE; // 1 hour (3600s)
CacheTTL.THEATER; // 6 hours (21600s)
CacheTTL.SCREEN; // 6 hours (21600s)
CacheTTL.SHOWTIME; // 5 minutes (300s)
CacheTTL.SEARCH; // 5 minutes (300s)
CacheTTL.TRENDING; // 6 hours (21600s)
CacheTTL.RECOMMENDATIONS; // 1 hour (3600s)
CacheTTL.ANALYTICS; // 15 minutes (900s)
CacheTTL.INVOICE; // 24 hours (86400s)
CacheTTL.USER_PROFILE; // 30 minutes (1800s)
```

## Graceful Degradation

The cache service is designed to handle Redis unavailability gracefully:

- **No Application Crashes**: All cache operations catch errors and continue
- **Fallback Behavior**: When Redis is unavailable:
  - `get()` returns `null`
  - `set()` silently fails
  - `getOrSet()` fetches data without caching
  - `invalidate()` returns 0
- **Health Monitoring**: Periodic health checks to track Redis availability
- **Automatic Reconnection**: Built-in retry mechanism attempts to reconnect

## Configuration

### Environment Variables

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_password  # Optional
REDIS_DB=0
```

### Connection Settings

The Redis configuration includes:

- **Max Retries**: 3 attempts with exponential backoff
- **Connection Timeout**: 10 seconds
- **Command Timeout**: 5 seconds
- **Keep Alive**: 30 seconds
- **Reconnect on Error**: Automatic for specific errors (READONLY, ECONNREFUSED, ETIMEDOUT)

## Requirements Mapping

This implementation satisfies the following requirements:

- **Requirement 34.1**: Cache movie catalog data for 1 hour
- **Requirement 34.2**: Cache theater and screen data for 6 hours
- **Requirement 34.3**: Cache user session data for token expiration duration
- **Requirement 34.4**: Cache search results for 5 minutes
- **Requirement 34.5**: Cache analytics data for 15 minutes
- **Requirement 34.6**: Implement cache invalidation on data updates
- **Requirement 34.7**: Use Redis with persistence enabled
- **Requirement 34.8**: Implement cache warming for frequently accessed data on startup

## Testing

Run the cache service tests:

```bash
bun test tests/unit/cache/cache.service.test.ts
```

Note: Tests require a running Redis instance. If Redis is not available, tests will demonstrate graceful degradation behavior.

## Monitoring

### Health Check

```typescript
import { RedisService } from "@/cache";

const isHealthy = await RedisService.isHealthy();
console.log("Redis status:", isHealthy ? "Connected" : "Unavailable");
```

### Cache Statistics

```typescript
const stats = await cacheService.getStats();
console.log("Total keys:", stats.totalKeys);
console.log("Memory used:", stats.memoryUsed);
```

### Connection Info

```typescript
const info = await RedisService.getInfo();
console.log("Connected:", info.connected);
console.log("Uptime:", info.uptime);
console.log("Memory:", info.usedMemory);
console.log("Clients:", info.connectedClients);
```

## Best Practices

1. **Use Predefined Keys**: Always use `CacheKeys` constants for consistency
2. **Set Appropriate TTLs**: Use `CacheTTL` constants based on data volatility
3. **Invalidate on Updates**: Call `invalidate()` when data changes
4. **Handle Null Returns**: Always check for `null` from `get()` operations
5. **Don't Cache Sensitive Data**: Avoid caching passwords, tokens, or PII
6. **Monitor Cache Hit Rates**: Use `getStats()` to track cache effectiveness

## Troubleshooting

### Redis Connection Issues

If you see connection errors:

1. Verify Redis is running: `redis-cli ping`
2. Check environment variables are set correctly
3. Ensure firewall allows connections to Redis port
4. Review Redis logs for authentication or permission issues

### Application Still Works Without Redis

This is expected behavior! The cache service implements graceful degradation, so the application continues to function without caching when Redis is unavailable.

### Performance Issues

If cache operations are slow:

1. Check Redis memory usage: `redis-cli info memory`
2. Monitor slow queries: `redis-cli slowlog get 10`
3. Review cache key patterns for efficiency
4. Consider adjusting TTL values to reduce cache size
