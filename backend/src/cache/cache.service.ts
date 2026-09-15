import { redis } from "./redis.service";

/**
 * Cache key patterns for different data types
 * Implements requirement 34.8 for organized cache key structure
 */
export const CacheKeys = {
  // Movie catalog (TTL: 1 hour)
  movie: (movieId: string) => `cache:movie:${movieId}`,
  movieList: (page: number, limit: number) => `cache:movies:list:${page}:${limit}`,

  // Theater and location (TTL: 6 hours)
  theater: (theaterId: string) => `cache:theater:${theaterId}`,
  theaterList: (city?: string) => (city ? `cache:theaters:city:${city}` : "cache:theaters:all"),
  screen: (screenId: string) => `cache:screen:${screenId}`,

  // Showtime (TTL: 5 minutes)
  showtime: (showtimeId: string) => `cache:showtime:${showtimeId}`,
  showtimesByMovie: (movieId: string, date: string) => `cache:showtimes:movie:${movieId}:${date}`,
  showtimesByTheater: (theaterId: string, date: string) =>
    `cache:showtimes:theater:${theaterId}:${date}`,

  // Search results (TTL: 5 minutes)
  search: (queryHash: string) => `cache:search:${queryHash}`,

  // Trending and recommendations (TTL: 6 hours for trending, 1 hour for recommendations)
  trending: () => "cache:trending:movies",
  recommendations: (userId: string) => `cache:recommendations:${userId}`,

  // Analytics (TTL: 15 minutes)
  analytics: (dateRange: string) => `cache:analytics:${dateRange}`,

  // Invoice (TTL: 24 hours)
  invoice: (bookingId: string) => `cache:invoice:${bookingId}`,

  // User profile (TTL: 30 minutes)
  userProfile: (userId: string) => `cache:user:profile:${userId}`,

  // Session management (TTL: 7 days)
  session: (sessionId: string) => `session:${sessionId}`,
  userSessions: (userId: string) => `session:user:${userId}:active`,

  // Seat locking (TTL: 10 minutes)
  seatLock: (showtimeId: string, seatId: string) => `lock:seat:${showtimeId}:${seatId}`,
  userSeats: (userId: string) => `lock:user:${userId}:seats`,
  showtimeLocks: (showtimeId: string) => `lock:showtime:${showtimeId}:locks`,

  // Rate limiting
  rateLimit: (identifier: string, window: string) => `ratelimit:${identifier}:${window}`,

  // Auth
  authLockout: (userId: string) => `auth:lockout:${userId}`,
  authReset: (token: string) => `auth:reset:${token}`,
  authVerify: (token: string) => `auth:verify:${token}`,

  // WebSocket
  wsConnection: (connectionId: string) => `ws:connection:${connectionId}`,
  wsRoom: (showtimeId: string) => `ws:room:${showtimeId}:connections`,
  wsUser: (userId: string) => `ws:user:${userId}:connections`,
} as const;

/**
 * Cache TTL (Time To Live) values in seconds
 * Based on requirements 34.1 through 34.5
 */
export const CacheTTL = {
  MOVIE: 3600, // 1 hour
  THEATER: 21600, // 6 hours
  SCREEN: 21600, // 6 hours
  SHOWTIME: 300, // 5 minutes
  SEARCH: 300, // 5 minutes
  TRENDING: 21600, // 6 hours
  RECOMMENDATIONS: 3600, // 1 hour
  ANALYTICS: 900, // 15 minutes
  INVOICE: 86400, // 24 hours
  USER_PROFILE: 1800, // 30 minutes
  SESSION: 604800, // 7 days
  SEAT_LOCK: 600, // 10 minutes
  AUTH_LOCKOUT: 1800, // 30 minutes
  AUTH_RESET: 3600, // 1 hour
  AUTH_VERIFY: 86400, // 24 hours
} as const;

/**
 * CacheService - Provides caching operations with Redis
 * Implements requirements 34.6, 34.7, and 34.8
 * Includes graceful degradation when Redis is unavailable
 */
export class CacheService {
  private isRedisAvailable: boolean = true;

  /**
   * Get a value from cache
   * @param key - Cache key
   * @returns Parsed value or null if not found
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redis.get(key);
      if (!data) return null;
      return JSON.parse(data) as T;
    } catch (error) {
      // Graceful degradation: return null if Redis is unavailable
      if (!this.isRedisAvailable) {
        return null;
      }
      console.error(`❌ Cache get error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Set a value in cache with optional TTL
   * @param key - Cache key
   * @param value - Value to cache
   * @param ttl - Time to live in seconds (optional)
   */
  async set(key: string, value: unknown, ttl?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      if (ttl) {
        await redis.setex(key, ttl, serialized);
      } else {
        await redis.set(key, serialized);
      }
    } catch (error) {
      // Graceful degradation: silently fail if Redis is unavailable
      if (!this.isRedisAvailable) {
        return;
      }
      console.error(`❌ Cache set error for key ${key}:`, error);
      // Don't throw error to prevent application failure
    }
  }

  /**
   * Get value from cache or fetch and cache it
   * Implements cache-aside pattern with graceful degradation
   * @param key - Cache key
   * @param fetcher - Function to fetch data if not in cache
   * @param ttl - Time to live in seconds
   * @returns Cached or fetched value
   */
  async getOrSet<T>(key: string, fetcher: () => Promise<T>, ttl: number): Promise<T> {
    try {
      // Try to get from cache first
      const cached = await this.get<T>(key);
      if (cached !== null) {
        return cached;
      }

      // Fetch fresh data
      const fresh = await fetcher();

      // Cache the fresh data (non-blocking)
      await this.set(key, fresh, ttl);

      return fresh;
    } catch (error) {
      // If Redis fails, just fetch the data without caching
      console.error(`❌ Cache getOrSet error for key ${key}:`, error);
      return await fetcher();
    }
  }

  /**
   * Delete a single key from cache
   * @param key - Cache key to delete
   */
  async delete(key: string): Promise<void> {
    try {
      await redis.del(key);
    } catch (error) {
      // Graceful degradation: silently fail if Redis is unavailable
      if (!this.isRedisAvailable) {
        return;
      }
      console.error(`❌ Cache delete error for key ${key}:`, error);
    }
  }

  /**
   * Invalidate cache entries matching a pattern
   * Implements requirement 34.6 for cache invalidation
   * @param pattern - Redis key pattern (e.g., "cache:movie:*")
   */
  async invalidate(pattern: string): Promise<number> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length === 0) {
        return 0;
      }
      await redis.del(...keys);
      console.log(`✅ Invalidated ${keys.length} cache entries matching pattern: ${pattern}`);
      return keys.length;
    } catch (error) {
      // Graceful degradation: return 0 if Redis is unavailable
      if (!this.isRedisAvailable) {
        return 0;
      }
      console.error(`❌ Cache invalidate error for pattern ${pattern}:`, error);
      return 0;
    }
  }

  /**
   * Invalidate multiple patterns at once
   * @param patterns - Array of Redis key patterns
   */
  async invalidateMultiple(patterns: string[]): Promise<number> {
    try {
      let totalInvalidated = 0;
      for (const pattern of patterns) {
        const count = await this.invalidate(pattern);
        totalInvalidated += count;
      }
      return totalInvalidated;
    } catch (error) {
      // Graceful degradation: return 0 if Redis is unavailable
      if (!this.isRedisAvailable) {
        return 0;
      }
      console.error(`❌ Cache invalidateMultiple error:`, error);
      return 0;
    }
  }

  /**
   * Check if a key exists in cache
   * @param key - Cache key
   * @returns True if key exists
   */
  async exists(key: string): Promise<boolean> {
    try {
      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      // Graceful degradation: return false if Redis is unavailable
      if (!this.isRedisAvailable) {
        return false;
      }
      console.error(`❌ Cache exists error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Get remaining TTL for a key
   * @param key - Cache key
   * @returns TTL in seconds, -1 if no expiry, -2 if key doesn't exist
   */
  async getTTL(key: string): Promise<number> {
    try {
      return await redis.ttl(key);
    } catch (error) {
      // Graceful degradation: return -2 if Redis is unavailable
      if (!this.isRedisAvailable) {
        return -2;
      }
      console.error(`❌ Cache getTTL error for key ${key}:`, error);
      return -2;
    }
  }

  /**
   * Extend TTL for an existing key
   * @param key - Cache key
   * @param ttl - New TTL in seconds
   */
  async extendTTL(key: string, ttl: number): Promise<boolean> {
    try {
      const result = await redis.expire(key, ttl);
      return result === 1;
    } catch (error) {
      // Graceful degradation: return false if Redis is unavailable
      if (!this.isRedisAvailable) {
        return false;
      }
      console.error(`❌ Cache extendTTL error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Increment a numeric value in cache
   * @param key - Cache key
   * @param amount - Amount to increment (default: 1)
   * @returns New value after increment
   */
  async increment(key: string, amount: number = 1): Promise<number> {
    try {
      return await redis.incrby(key, amount);
    } catch (error) {
      // Graceful degradation: return 0 if Redis is unavailable
      if (!this.isRedisAvailable) {
        return 0;
      }
      console.error(`❌ Cache increment error for key ${key}:`, error);
      return 0;
    }
  }

  /**
   * Decrement a numeric value in cache
   * @param key - Cache key
   * @param amount - Amount to decrement (default: 1)
   * @returns New value after decrement
   */
  async decrement(key: string, amount: number = 1): Promise<number> {
    try {
      return await redis.decrby(key, amount);
    } catch (error) {
      // Graceful degradation: return 0 if Redis is unavailable
      if (!this.isRedisAvailable) {
        return 0;
      }
      console.error(`❌ Cache decrement error for key ${key}:`, error);
      return 0;
    }
  }

  /**
   * Clear all cache entries (use with caution!)
   */
  async clear(): Promise<void> {
    try {
      await redis.flushdb();
      console.log("✅ Cache cleared successfully");
    } catch (error) {
      // Graceful degradation: silently fail if Redis is unavailable
      if (!this.isRedisAvailable) {
        return;
      }
      console.error("❌ Cache clear error:", error);
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{
    totalKeys: number;
    memoryUsed: string;
    hitRate?: number;
  }> {
    try {
      const info = await redis.info("stats");
      const dbSize = await redis.dbsize();

      const lines = info.split("\r\n");
      const stats: Record<string, string> = {};

      lines.forEach((line) => {
        const [key, value] = line.split(":");
        if (key && value) {
          stats[key] = value;
        }
      });

      const memoryInfo = await redis.info("memory");
      const memoryLines = memoryInfo.split("\r\n");
      let memoryUsed = "0";

      memoryLines.forEach((line) => {
        const [key, value] = line.split(":");
        if (key === "used_memory_human" && value) {
          memoryUsed = value;
        }
      });

      return {
        totalKeys: dbSize,
        memoryUsed,
      };
    } catch (error) {
      // Graceful degradation: return default values if Redis is unavailable
      if (!this.isRedisAvailable) {
        return {
          totalKeys: 0,
          memoryUsed: "0 (Redis unavailable)",
        };
      }
      console.error("❌ Cache getStats error:", error);
      return {
        totalKeys: 0,
        memoryUsed: "0",
      };
    }
  }
}

export const cacheService = new CacheService();
