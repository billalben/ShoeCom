import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

/** Keep crawlers on the storefront: account, cart and admin pages are private. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dashboard",
        "/api",
        "/bag",
        "/checkout",
        "/sign-in",
        "/sign-up",
        "/forgot-password",
        "/reset-password",
        "/verify-email",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
