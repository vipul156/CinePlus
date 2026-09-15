import "../../../tests/setup";
import { describe, it, expect, beforeEach, afterEach, mock } from "bun:test";
import { CacheService, CacheKeys, CacheTTL } from "@/cache/cache.service";
import { redis } from "@/cache/redis.service";

describe("CacheService", () => {
  let cacheService: CacheService;

  beforeEach(() => {
    cacheService = new CacheService();
  });

  afterEach(async () => {
    // Clean up test keys
    const testKeys = await redis.keys("test:*");
    if (testKeys.length > 0) {
      await redis.del(...testKeys);
    }
  });

  describe("get and set", () => {
    it("should set and get a string value", async () => {
      const key = "test:string";
      const value = "hello world";

      await cacheService.set(key, value);
      const result = await cacheService.get<string>(key);

      expect(result).toBe(value);
    });

    it("should set and get an object value", async () => {
      const key = "test:object";
      const value = { id: "123", name: "Test Movie", rating: 4.5 };

      await cacheService.set(key, value);
      const result = await cacheService.get<typeof value>(key);

      expect(result).toEqual(value);
    });

    it("should set value with TTL", async () => {
      const key = "test:ttl";
      const value = "expires soon";
      const ttl = 2; // 2 seconds

      await cacheService.set(key, value, ttl);
      const result = await cacheService.get<string>(key);
      expect(result).toBe(value);

      // Check TTL
      const remainingTTL = await cacheService.getTTL(key);
      expect(remainingTTL).toBeGreaterThan(0);
      expect(remainingTTL).toBeLessThanOrEqual(ttl);
    });

    it("should return null for non-existent key", async () => {
      const result = await cacheService.get("test:nonexistent");
      expect(result).toBeNull();
    });
  });

  describe("getOrSet", () => {
    it("should fetch and cache value if not in cache", async () => {
      const key = "test:getOrSet";
      const value = { data: "fresh data" };
      const fetcher = mock(() => Promise.resolve(value));

      const result = await cacheService.getOrSet(key, fetcher, 60);

      expect(result).toEqual(value);
      expect(fetcher).toHaveBeenCalledTimes(1);

      // Verify it was cached
      const cached = await cacheService.get(key);
      expect(cached).toEqual(value);
    });

    it("should return cached value without calling fetcher", async () => {
      const key = "test:getOrSet:cached";
      const cachedValue = { data: "cached data" };
      const fetcher = mock(() => Promise.resolve({ data: "fresh data" }));

      // Pre-populate cache
      await cacheService.set(key, cachedValue, 60);

      const result = await cacheService.getOrSet(key, fetcher, 60);

      expect(result).toEqual(cachedValue);
      expect(fetcher).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete a key", async () => {
      const key = "test:delete";
      await cacheService.set(key, "value");

      await cacheService.delete(key);

      const result = await cacheService.get(key);
      expect(result).toBeNull();
    });
  });

  describe("invalidate", () => {
    it("should invalidate keys matching pattern", async () => {
      // Create multiple keys
      await cacheService.set("test:movie:1", { id: "1" });
      await cacheService.set("test:movie:2", { id: "2" });
      await cacheService.set("test:theater:1", { id: "1" });

      const count = await cacheService.invalidate("test:movie:*");

      expect(count).toBe(2);

      // Verify movie keys are deleted
      expect(await cacheService.get("test:movie:1")).toBeNull();
      expect(await cacheService.get("test:movie:2")).toBeNull();

      // Verify theater key still exists
      expect(await cacheService.get("test:theater:1")).not.toBeNull();
    });

    it("should return 0 when no keys match pattern", async () => {
      const count = await cacheService.invalidate("test:nonexistent:*");
      expect(count).toBe(0);
    });
  });

  describe("invalidateMultiple", () => {
    it("should invalidate multiple patterns", async () => {
      await cacheService.set("test:movie:1", { id: "1" });
      await cacheService.set("test:movie:2", { id: "2" });
      await cacheService.set("test:theater:1", { id: "1" });
      await cacheService.set("test:theater:2", { id: "2" });

      const count = await cacheService.invalidateMultiple(["test:movie:*", "test:theater:*"]);

      expect(count).toBe(4);
    });
  });

  describe("exists", () => {
    it("should return true for existing key", async () => {
      const key = "test:exists";
      await cacheService.set(key, "value");

      const exists = await cacheService.exists(key);
      expect(exists).toBe(true);
    });

    it("should return false for non-existent key", async () => {
      const exists = await cacheService.exists("test:nonexistent");
      expect(exists).toBe(false);
    });
  });

  describe("getTTL", () => {
    it("should return TTL for key with expiration", async () => {
      const key = "test:ttl";
      await cacheService.set(key, "value", 60);

      const ttl = await cacheService.getTTL(key);
      expect(ttl).toBeGreaterThan(0);
      expect(ttl).toBeLessThanOrEqual(60);
    });

    it("should return -1 for key without expiration", async () => {
      const key = "test:no-ttl";
      await cacheService.set(key, "value");

      const ttl = await cacheService.getTTL(key);
      expect(ttl).toBe(-1);
    });

    it("should return -2 for non-existent key", async () => {
      const ttl = await cacheService.getTTL("test:nonexistent");
      expect(ttl).toBe(-2);
    });
  });

  describe("extendTTL", () => {
    it("should extend TTL for existing key", async () => {
      const key = "test:extend";
      await cacheService.set(key, "value", 10);

      const extended = await cacheService.extendTTL(key, 60);
      expect(extended).toBe(true);

      const ttl = await cacheService.getTTL(key);
      expect(ttl).toBeGreaterThan(10);
    });

    it("should return false for non-existent key", async () => {
      const extended = await cacheService.extendTTL("test:nonexistent", 60);
      expect(extended).toBe(false);
    });
  });

  describe("increment and decrement", () => {
    it("should increment a counter", async () => {
      const key = "test:counter";

      const value1 = await cacheService.increment(key);
      expect(value1).toBe(1);

      const value2 = await cacheService.increment(key, 5);
      expect(value2).toBe(6);
    });

    it("should decrement a counter", async () => {
      const key = "test:counter";
      await cacheService.set(key, "10");

      const value1 = await cacheService.decrement(key);
      expect(value1).toBe(9);

      const value2 = await cacheService.decrement(key, 3);
      expect(value2).toBe(6);
    });
  });

  describe("getStats", () => {
    it("should return cache statistics", async () => {
      const stats = await cacheService.getStats();

      expect(stats).toHaveProperty("totalKeys");
      expect(stats).toHaveProperty("memoryUsed");
      expect(typeof stats.totalKeys).toBe("number");
      expect(typeof stats.memoryUsed).toBe("string");
    });
  });
});

describe("CacheKeys", () => {
  it("should generate correct movie cache key", () => {
    const key = CacheKeys.movie("123");
    expect(key).toBe("cache:movie:123");
  });

  it("should generate correct theater cache key", () => {
    const key = CacheKeys.theater("456");
    expect(key).toBe("cache:theater:456");
  });

  it("should generate correct showtime cache key", () => {
    const key = CacheKeys.showtime("789");
    expect(key).toBe("cache:showtime:789");
  });

  it("should generate correct search cache key", () => {
    const key = CacheKeys.search("abc123");
    expect(key).toBe("cache:search:abc123");
  });

  it("should generate correct session cache key", () => {
    const key = CacheKeys.session("session-123");
    expect(key).toBe("session:session-123");
  });

  it("should generate correct seat lock cache key", () => {
    const key = CacheKeys.seatLock("showtime-1", "seat-A1");
    expect(key).toBe("lock:seat:showtime-1:seat-A1");
  });
});

describe("CacheTTL", () => {
  it("should have correct TTL values", () => {
    expect(CacheTTL.MOVIE).toBe(3600); // 1 hour
    expect(CacheTTL.THEATER).toBe(21600); // 6 hours
    expect(CacheTTL.SEARCH).toBe(300); // 5 minutes
    expect(CacheTTL.ANALYTICS).toBe(900); // 15 minutes
    expect(CacheTTL.INVOICE).toBe(86400); // 24 hours
    expect(CacheTTL.SEAT_LOCK).toBe(600); // 10 minutes
  });
});
