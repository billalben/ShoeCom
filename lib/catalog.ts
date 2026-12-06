import "server-only";
import prisma from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";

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
