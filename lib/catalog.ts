import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import prisma from "@/lib/db";
import { TAGS } from "@/lib/cache-tags";
import type { Category, Prisma } from "@/lib/generated/prisma/client";

export const CATEGORIES = {
  all: "All Products",
  men: "Products for Men",
  women: "Products for Women",
  kids: "Products for Kids",
} as const;
export type CategorySlug = keyof typeof CATEGORIES;

export const SORTS = {
  newest: { label: "Newest", orderBy: { createdAt: "desc" } },
  "price-asc": { label: "Price: low to high", orderBy: { price: "asc" } },
  "price-desc": { label: "Price: high to low", orderBy: { price: "desc" } },
} as const satisfies Record<
  string,
  { label: string; orderBy: Prisma.ProductOrderByWithRelationInput }
>;
export type SortKey = keyof typeof SORTS;

export const PAGE_SIZE = 9;

export const productCardSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  images: true,
  price: true,
  compareAtPrice: true,
} satisfies Prisma.ProductSelect;

export function isCategory(value: string): value is CategorySlug {
  return value in CATEGORIES;
}

/** Normalise untrusted search params into a catalog query. */
export function parseCatalogParams(
  params: Record<string, string | string[] | undefined>,
) {
  const first = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value[0] : value) ?? "";
  const q = first(params.q).trim().slice(0, 80);
  const sortParam = first(params.sort);
  const sort: SortKey = sortParam in SORTS ? (sortParam as SortKey) : "newest";
  const page = Math.max(
    1,
    Math.min(1000, Number.parseInt(first(params.page), 10) || 1),
  );
  return { q, sort, page };
}

export async function searchProducts({
  category,
  q,
  sort,
  page,
}: {
  category: CategorySlug;
  q: string;
  sort: SortKey;
  page: number;
}) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  const where: Prisma.ProductWhereInput = {
    status: "published",
    ...(category === "all" ? {} : { category }),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, products] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      select: productCardSelect,
      orderBy: [SORTS[sort].orderBy, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  return { total, products, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Up to three featured products for the homepage. */
export async function getFeaturedProducts() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  return prisma.product.findMany({
    where: { status: "published", isFeatured: true },
    select: productCardSelect,
    orderBy: { createdAt: "desc" },
    take: 3,
  });
}

/**
 * Up to three other published products from the same category, or featured
 * products when the category has nothing else.
 */
export async function getRelatedProducts(
  productId: string,
  category: Category,
) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  const base = { status: "published" as const, id: { not: productId } };
  const sameCategory = await prisma.product.findMany({
    where: { ...base, category },
    select: productCardSelect,
    orderBy: { createdAt: "desc" },
    take: 3,
  });
  if (sameCategory.length > 0) {
    return { products: sameCategory, sameCategory: true };
  }
  const featured = await prisma.product.findMany({
    where: { ...base, isFeatured: true },
    select: productCardSelect,
    orderBy: { createdAt: "desc" },
    take: 3,
  });
  return { products: featured, sameCategory: false };
}

/**
 * A published product for its page, or null. Tagged with the product id too,
 * so a stock change (checkout, cancelled order) refreshes only this page.
 */
export async function getProductBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  const product = await prisma.product.findFirst({
    where: { slug, status: "published" },
    select: {
      price: true,
      compareAtPrice: true,
      images: true,
      description: true,
      name: true,
      id: true,
      slug: true,
      category: true,
      variants: { select: { id: true, size: true, stock: true, color: true } },
    },
  });
  if (product) cacheTag(TAGS.product(product.id));
  return product;
}

/** Slugs to prerender at build time (every published product). */
export async function getPublishedSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  const products = await prisma.product.findMany({
    where: { status: "published" },
    select: { slug: true },
  });
  return products.map((product) => product.slug);
}

/** Active homepage banners, in display order. */
export async function getActiveBanners() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.banners);

  return prisma.banner.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, title: true, imageString: true, linkUrl: true },
  });
}
