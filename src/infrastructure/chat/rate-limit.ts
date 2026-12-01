import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

let _redis: Redis | null = null;

function getRedis(): Redis | null {
  if (_redis) return _redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token && token.length > 20) {
    try {
      _redis = new Redis({ url, token });
      return _redis;
    } catch (e) {
      console.warn("[RateLimit] Redis connection failed:", e);
      return null;
    }
  }
  return null;
}

export async function checkRateLimit(
  userId: string,
  routeKey: string,
  limits: { window: string; limit: number }[]
): Promise<{ success: boolean; limit?: number; remaining?: number; reset?: number }> {
  const redis = getRedis();
  if (!redis) {
    // Graceful fallback for local development/tests when Redis is not available
    return { success: true };
  }

  for (const { window, limit } of limits) {
    const ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, window as `${number} s` | `${number} m` | `${number} h` | `${number} d`),
      prefix: `tinted:ratelimit:${routeKey}`,
    });

    try {
      const result = await ratelimit.limit(userId);
      if (!result.success) {
        return {
          success: false,
          limit: result.limit,
          remaining: result.remaining,
          reset: result.reset,
        };
      }
    } catch (e) {
      console.warn("[RateLimit] Error during rate check (failing open):", e);
      return { success: true };
    }
  }

  return { success: true };
}
