import { Elysia, t } from "elysia";
import { redis } from "../../config/redis";
import { env } from "../../config/env";

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyPrefix?: string;
}

const defaultConfigs = {
  unauthenticated: { windowMs: 15 * 60 * 1000, maxRequests: 100 },
  authenticated: { windowMs: 15 * 60 * 1000, maxRequests: 1000 },
  booking: { windowMs: 60 * 1000, maxRequests: 5 },
};

async function checkRateLimit(
  key: string,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
  const { windowMs, maxRequests, keyPrefix = "ratelimit" } = config;
  const fullKey = `${keyPrefix}:${key}`;
  const now = Date.now();
  const windowStart = now - windowMs;

  const pipeline = redis.pipeline();
  pipeline.zremrangebyscore(fullKey, 0, windowStart);
  pipeline.zcard(fullKey);
  pipeline.zadd(fullKey, now, `${now}:${Math.random()}`);
  pipeline.expire(fullKey, Math.ceil(windowMs / 1000));

  const results = await pipeline.exec();
  const currentCount = (results?.[1]?.[1] as number) || 0;

  const remaining = Math.max(0, maxRequests - currentCount - 1);
  const resetTime = now + windowMs;

  return {
    allowed: currentCount < maxRequests,
    remaining,
    resetTime,
  };
}

export const rateLimitMiddleware = (config?: Partial<typeof defaultConfigs>) => {
  const mergedConfig = { ...defaultConfigs, ...config };

  return (app: Elysia) =>
    app.use(async ({ request, set, ip, headers }) => {
      const authHeader = headers.authorization;
      const isAuthenticated = !!authHeader;

      const rateConfig = isAuthenticated
        ? { ...mergedConfig.authenticated, keyPrefix: "ratelimit:auth" }
        : { ...mergedConfig.unauthenticated, keyPrefix: "ratelimit:unauth" };

      const clientIp = ip || "unknown";
      const userId = isAuthenticated ? "user" : clientIp;

      const result = await checkRateLimit(userId, rateConfig);

      set.headers["X-RateLimit-Limit"] = String(rateConfig.maxRequests);
      set.headers["X-RateLimit-Remaining"] = String(result.remaining);
      set.headers["X-RateLimit-Reset"] = String(Math.ceil(result.resetTime / 1000));

      if (!result.allowed) {
        set.status = 429;
        return {
          success: false,
          error: "Too Many Requests",
          message: "Rate limit exceeded. Please try again later.",
          retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000),
        };
      }
    });
};

export const bookingRateLimit = (app: Elysia) =>
  app.use(async ({ request, set, ip, headers }) => {
    const authHeader = headers.authorization;
    if (!authHeader) {
      set.status = 401;
      return {
        success: false,
        error: "Unauthorized",
        message: "Authentication required for booking",
      };
    }

    const clientIp = ip || "unknown";
    const result = await checkRateLimit(`booking:${clientIp}`, {
      ...mergedConfig.booking,
      keyPrefix: "ratelimit:booking",
    });

    set.headers["X-RateLimit-Limit"] = String(mergedConfig.booking.maxRequests);
    set.headers["X-RateLimit-Remaining"] = String(result.remaining);
    set.headers["X-RateLimit-Reset"] = String(Math.ceil(result.resetTime / 1000));

    if (!result.allowed) {
      set.status = 429;
      return {
        success: false,
        error: "Too Many Requests",
        message: "Booking rate limit exceeded. Please try again later.",
        retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000),
      };
    }
  });
