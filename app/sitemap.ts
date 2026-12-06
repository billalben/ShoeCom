import type { MetadataRoute } from "next";
import { CATEGORIES, getPublishedSlugs } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/site";

/** Public storefront pages: home, the category listings and every product. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getPublishedSlugs();

  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    ...Object.keys(CATEGORIES).map((category) => ({
      url: absoluteUrl(`/products/${category}`),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...slugs.map((slug) => ({
      url: absoluteUrl(`/product/${slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
