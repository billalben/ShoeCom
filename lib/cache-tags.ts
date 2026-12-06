/**
 * Cache tags for storefront data cached with "use cache" (Cache Components).
 * Mutations expire exactly what they change with `updateTag`:
 * - admin product create/edit/delete -> `products` (every list and page)
 * - stock changes (checkout, order cancel) -> `product:<id>` (that page only;
 *   lists and cards don't show stock)
 * - admin banner changes -> `banners`
 */
export const TAGS = {
  products: "products",
  banners: "banners",
  product: (id: string) => `product:${id}`,
} as const;
