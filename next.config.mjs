/**
 * Security headers sent on every response. A full script/style CSP is left for
 * later (UploadThing and Next inline scripts need nonces); this policy only
 * locks down framing, plugins, <base> and form targets, which is safe today.
 */
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Content-Security-Policy",
    value:
      "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Storefront data is cached with "use cache" + tags (see lib/cache-tags.ts);
  // session-dependent UI streams in behind Suspense.
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  images: {
    // Served as AVIF (WebP fallback) at the size each layout needs.
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    // Optimized images are content-addressed by URL; keep them a month.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "utfs.io",
        port: "",
      },
      {
        protocol: "https",
        hostname: "**.ufs.sh",
        port: "",
      },
    ],
  },
};

export default nextConfig;
