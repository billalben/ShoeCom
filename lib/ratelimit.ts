import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "@/lib/redis";

/** Bag add/remove: generous for real shoppers, stops scripted hammering. */
const cartLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  prefix: "ratelimit:cart",
});

/** Product and banner create/edit/delete. */
const adminLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  prefix: "ratelimit:admin",
});

/** Placing orders: a real shopper never needs more than a few a minute. */
const checkoutLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 m"),
  prefix: "ratelimit:checkout",
});

export class RateLimitError extends Error {
  constructor() {
    super("Too many requests. Please wait a moment and try again.");
    this.name = "RateLimitError";
  }
}

async function check(limiter: Ratelimit, key: string) {
  const { success } = await limiter.limit(key);
  return success;
}

export const limitCart = (userId: string) => check(cartLimiter, userId);
export const limitAdmin = (userId: string) => check(adminLimiter, userId);
export const limitCheckout = (userId: string) => check(checkoutLimiter, userId);
