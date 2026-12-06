import "server-only";
import { env } from "@/lib/env";

/** Store-wide details for metadata, the sitemap and structured data. */
export const SITE = {
  name: "ShoeCom",
  description:
    "Sneakers and everyday shoes for men, women and kids, with free shipping on orders over $150.",
  /** Public origin: the same URL Better Auth uses for links in emails. */
  url: new URL(env.BETTER_AUTH_URL),
} as const;

/** Absolute URL for a path on this site. */
export const absoluteUrl = (path: string) => new URL(path, SITE.url).toString();
