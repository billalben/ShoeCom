import prisma from "@/lib/db";
import { productCardSelect } from "@/lib/catalog";
import type { Category } from "@/lib/generated/prisma/client";
import { ProductCard } from "./ProductCard";

/**
 * Up to three other published products from the same category; falls back
 * to featured products when the category has nothing else.
 */
export async function RelatedProducts({
  productId,
  category,
}: {
  productId: string;
  category: Category;
}) {
  const base = { status: "published" as const, id: { not: productId } };
  let products = await prisma.product.findMany({
    where: { ...base, category },
    select: productCardSelect,
    orderBy: { createdAt: "desc" },
    take: 3,
  });
  const sameCategory = products.length > 0;
  if (!sameCategory) {
    products = await prisma.product.findMany({
      where: { ...base, isFeatured: true },
      select: productCardSelect,
      orderBy: { createdAt: "desc" },
      take: 3,
    });
  }
  if (products.length === 0) return null;

  return (
    <section className="mt-16" aria-labelledby="related-heading">
      <h2
        id="related-heading"
        className="text-2xl font-extrabold tracking-tight"
      >
        {sameCategory ? "You might also like" : "Featured items"}
      </h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((item) => (
          <ProductCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
