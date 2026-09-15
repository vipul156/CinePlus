import { env } from "./env";
import type { RedisOptions } from "ioredis";

/**
 * Redis configuration with connection pooling and retry strategy
 * Implements requirements 34.7 and 34.8 for Redis-based caching
 */
export const redisConfig: RedisOptions = {
  host: env.REDIS_HOST,
  port: parseInt(env.REDIS_PORT, 10),
  password: env.REDIS_PASSWORD || undefined,
  db: parseInt(env.REDIS_DB, 10),

  // Connection pooling
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  enableOfflineQueue: true,
  lazyConnect: false,
  keepAlive: 30000, // Keep connection alive for 30 seconds

  // Retry strategy with exponential backoff
  retryStrategy: (times: number) => {
    if (times > 3) {
      // Stop retrying after 3 attempts
      console.error("❌ Redis connection failed after 3 retries");
      return null;
    }
    // Exponential backoff: 200ms, 400ms, 800ms
    const delay = Math.min(times * 200, 2000);
    console.log(`🔄 Redis retry attempt ${times}, waiting ${delay}ms`);
    return delay;
  },

  // Reconnect on specific errors
  reconnectOnError: (err: Error) => {
    const targetErrors = ["READONLY", "ECONNREFUSED", "ETIMEDOUT"];
    const shouldReconnect = targetErrors.some((targetError) => err.message.includes(targetError));
    if (shouldReconnect) {
      console.log(`🔄 Redis reconnecting due to error: ${err.message}`);
    }
    return shouldReconnect;
  },

  // Connection timeout
  connectTimeout: 10000, // 10 seconds

  // Command timeout
  commandTimeout: 5000, // 5 seconds
};
