import "../../../tests/setup";
import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { RedisService, redis } from "@/cache/redis.service";

describe("Redis Integration Tests", () => {
  beforeAll(async () => {
    // Wait for Redis to be ready
    await new Promise((resolve) => setTimeout(resolve, 1000));
  });

  afterAll(async () => {
    // Clean up test keys
    const testKeys = await redis.keys("integration:test:*");
    if (testKeys.length > 0) {
      await redis.del(...testKeys);
    }
  });

  describe("Redis Connection", () => {
    it("should connect to Redis successfully", async () => {
      const isHealthy = await RedisService.isHealthy();
      expect(isHealthy).toBe(true);
    });

    it("should ping Redis", async () => {
      const result = await redis.ping();
      expect(result).toBe("PONG");
    });

    it("should get Redis info", async () => {
      const info = await RedisService.getInfo();
      expect(info).not.toBeNull();
      expect(info?.connected).toBe(true);
      expect(info?.uptime).toBeGreaterThan(0);
    });
  });

  describe("Basic Redis Operations", () => {
    it("should set and get a string value", async () => {
      const key = "integration:test:string";
      const value = "test value";

      await redis.set(key, value);
      const result = await redis.get(key);

      expect(result).toBe(value);
    });

    it("should set value with expiration", async () => {
      const key = "integration:test:expiry";
      const value = "expires";

      await redis.setex(key, 2, value);
      const result = await redis.get(key);
      expect(result).toBe(value);

      const ttl = await redis.ttl(key);
      expect(ttl).toBeGreaterThan(0);
      expect(ttl).toBeLessThanOrEqual(2);
    });

    it("should delete a key", async () => {
      const key = "integration:test:delete";
      await redis.set(key, "value");

      const deleted = await redis.del(key);
      expect(deleted).toBe(1);

      const result = await redis.get(key);
      expect(result).toBeNull();
    });

    it("should check if key exists", async () => {
      const key = "integration:test:exists";
      await redis.set(key, "value");

      const exists = await redis.exists(key);
      expect(exists).toBe(1);

      await redis.del(key);
      const notExists = await redis.exists(key);
      expect(notExists).toBe(0);
    });
  });

  describe("Redis Pattern Operations", () => {
    it("should find keys by pattern", async () => {
      // Create test keys
      await redis.set("integration:test:pattern:1", "value1");
      await redis.set("integration:test:pattern:2", "value2");
      await redis.set("integration:test:other", "value3");

      const keys = await redis.keys("integration:test:pattern:*");
      expect(keys.length).toBe(2);
      expect(keys).toContain("integration:test:pattern:1");
      expect(keys).toContain("integration:test:pattern:2");
    });

    it("should delete multiple keys", async () => {
      await redis.set("integration:test:multi:1", "value1");
      await redis.set("integration:test:multi:2", "value2");

      const deleted = await redis.del("integration:test:multi:1", "integration:test:multi:2");
      expect(deleted).toBe(2);
    });
  });

  describe("Redis Atomic Operations", () => {
    it("should increment a counter", async () => {
      const key = "integration:test:counter";

      const value1 = await redis.incr(key);
      expect(value1).toBe(1);

      const value2 = await redis.incrby(key, 5);
      expect(value2).toBe(6);
    });

    it("should decrement a counter", async () => {
      const key = "integration:test:decr";
      await redis.set(key, "10");

      const value1 = await redis.decr(key);
      expect(value1).toBe(9);

      const value2 = await redis.decrby(key, 3);
      expect(value2).toBe(6);
    });
  });

  describe("Redis Hash Operations", () => {
    it("should set and get hash fields", async () => {
      const key = "integration:test:hash";

      await redis.hset(key, "field1", "value1");
      await redis.hset(key, "field2", "value2");

      const value1 = await redis.hget(key, "field1");
      expect(value1).toBe("value1");

      const all = await redis.hgetall(key);
      expect(all).toEqual({ field1: "value1", field2: "value2" });
    });

    it("should delete hash fields", async () => {
      const key = "integration:test:hash:del";
      await redis.hset(key, "field1", "value1");
      await redis.hset(key, "field2", "value2");

      const deleted = await redis.hdel(key, "field1");
      expect(deleted).toBe(1);

      const value = await redis.hget(key, "field1");
      expect(value).toBeNull();
    });
  });

  describe("Redis Set Operations", () => {
    it("should add and get set members", async () => {
      const key = "integration:test:set";

      await redis.sadd(key, "member1", "member2", "member3");

      const members = await redis.smembers(key);
      expect(members.length).toBe(3);
      expect(members).toContain("member1");
      expect(members).toContain("member2");
      expect(members).toContain("member3");
    });

    it("should check set membership", async () => {
      const key = "integration:test:set:member";
      await redis.sadd(key, "member1");

      const isMember = await redis.sismember(key, "member1");
      expect(isMember).toBe(1);

      const notMember = await redis.sismember(key, "member2");
      expect(notMember).toBe(0);
    });

    it("should remove set members", async () => {
      const key = "integration:test:set:rem";
      await redis.sadd(key, "member1", "member2");

      const removed = await redis.srem(key, "member1");
      expect(removed).toBe(1);

      const members = await redis.smembers(key);
      expect(members).toEqual(["member2"]);
    });
  });

  describe("Redis Pipeline Operations", () => {
    it("should execute pipeline commands", async () => {
      const pipeline = redis.pipeline();

      pipeline.set("integration:test:pipe:1", "value1");
      pipeline.set("integration:test:pipe:2", "value2");
      pipeline.get("integration:test:pipe:1");
      pipeline.get("integration:test:pipe:2");

      const results = await pipeline.exec();

      expect(results).not.toBeNull();
      expect(results?.length).toBe(4);
      expect(results?.[2][1]).toBe("value1");
      expect(results?.[3][1]).toBe("value2");
    });
  });

  describe("Redis Transaction Operations", () => {
    it("should execute multi/exec transaction", async () => {
      const key = "integration:test:transaction";

      const multi = redis.multi();
      multi.set(key, "0");
      multi.incr(key);
      multi.incr(key);
      multi.incr(key);

      const results = await multi.exec();

      expect(results).not.toBeNull();
      expect(results?.length).toBe(4);
      expect(results?.[3][1]).toBe(3);

      const finalValue = await redis.get(key);
      expect(finalValue).toBe("3");
    });
  });

  describe("Redis Retry Strategy", () => {
    it("should have retry strategy configured", () => {
      const instance = RedisService.getInstance();
      expect(instance.options.retryStrategy).toBeDefined();
    });

    it("should have reconnect on error configured", () => {
      const instance = RedisService.getInstance();
      expect(instance.options.reconnectOnError).toBeDefined();
    });
  });

  describe("Redis Connection Pool", () => {
    it("should have connection pool settings", () => {
      const instance = RedisService.getInstance();
      expect(instance.options.maxRetriesPerRequest).toBe(3);
      expect(instance.options.enableReadyCheck).toBe(true);
      expect(instance.options.enableOfflineQueue).toBe(true);
      expect(instance.options.keepAlive).toBe(30000);
    });
  });
});
