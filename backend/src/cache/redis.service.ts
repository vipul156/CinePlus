import Redis from "ioredis";
import { redisConfig } from "@config/redis";

/**
 * RedisService - Singleton service for Redis connection management
 * Implements connection pooling and error handling for requirements 34.7 and 34.8
 */
class RedisService {
  private static instance: Redis;
  private static pubSubInstance: Redis;

  /**
   * Get the main Redis instance for general operations
   */
  static getInstance(): Redis {
    if (!RedisService.instance) {
      RedisService.instance = new Redis(redisConfig);

      RedisService.instance.on("connect", () => {
        console.log("✅ Redis connected successfully");
      });

      RedisService.instance.on("ready", () => {
        console.log("✅ Redis is ready to accept commands");
      });

      RedisService.instance.on("error", (error) => {
        // Suppress connection errors to prevent application crash
        // Application will continue to work without cache
        if (
          error.message.includes("ECONNREFUSED") ||
          error.message.includes("Connection is closed")
        ) {
          console.warn("⚠️  Redis unavailable - running without cache");
        } else {
          console.error("❌ Redis connection error:", error.message);
        }
      });

      RedisService.instance.on("close", () => {
        console.log("⚠️  Redis connection closed");
      });

      RedisService.instance.on("reconnecting", (delay: number) => {
        console.log(`🔄 Redis reconnecting in ${delay}ms`);
      });

      RedisService.instance.on("end", () => {
        console.log("⚠️  Redis connection ended");
      });
    }
    return RedisService.instance;
  }

  /**
   * Get a separate Redis instance for pub/sub operations
   * Pub/sub requires a dedicated connection
   */
  static getPubSubInstance(): Redis {
    if (!RedisService.pubSubInstance) {
      RedisService.pubSubInstance = new Redis(redisConfig);

      RedisService.pubSubInstance.on("connect", () => {
        console.log("✅ Redis Pub/Sub connected successfully");
      });

      RedisService.pubSubInstance.on("error", (error) => {
        // Suppress connection errors to prevent application crash
        if (
          error.message.includes("ECONNREFUSED") ||
          error.message.includes("Connection is closed")
        ) {
          console.warn("⚠️  Redis Pub/Sub unavailable - real-time features may be limited");
        } else {
          console.error("❌ Redis Pub/Sub connection error:", error.message);
        }
      });
    }
    return RedisService.pubSubInstance;
  }

  /**
   * Check if Redis is connected and ready
   */
  static async isHealthy(): Promise<boolean> {
    try {
      const instance = RedisService.getInstance();
      const result = await instance.ping();
      return result === "PONG";
    } catch (error) {
      console.error("❌ Redis health check failed:", error);
      return false;
    }
  }

  /**
   * Get Redis connection info
   */
  static async getInfo(): Promise<{
    connected: boolean;
    uptime: number;
    usedMemory: string;
    connectedClients: number;
  } | null> {
    try {
      const instance = RedisService.getInstance();
      const info = await instance.info();
      const lines = info.split("\r\n");
      const data: Record<string, string> = {};

      lines.forEach((line) => {
        const [key, value] = line.split(":");
        if (key && value) {
          data[key] = value;
        }
      });

      return {
        connected: instance.status === "ready",
        uptime: parseInt(data.uptime_in_seconds || "0", 10),
        usedMemory: data.used_memory_human || "0",
        connectedClients: parseInt(data.connected_clients || "0", 10),
      };
    } catch (error) {
      console.error("❌ Failed to get Redis info:", error);
      return null;
    }
  }

  /**
   * Gracefully disconnect from Redis
   */
  static async disconnect(): Promise<void> {
    try {
      if (RedisService.instance) {
        await RedisService.instance.quit();
        console.log("✅ Redis main connection closed gracefully");
      }
      if (RedisService.pubSubInstance) {
        await RedisService.pubSubInstance.quit();
        console.log("✅ Redis Pub/Sub connection closed gracefully");
      }
    } catch (error) {
      console.error("❌ Error disconnecting from Redis:", error);
    }
  }
}

export const redis = RedisService.getInstance();
export const redisPubSub = RedisService.getPubSubInstance();
export { RedisService };
