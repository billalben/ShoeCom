import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SearchXIcon } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { CatalogToolbar } from "@/components/storefront/CatalogToolbar";
import { Pagination } from "@/components/Pagination";
import { buttonVariants } from "@/components/ui/button";
import {
  CATEGORIES,
  isCategory,
  parseCatalogParams,
  searchProducts,
  SORTS,
} from "@/lib/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>;
}): Promise<Metadata> {
  const { name } = await params;
  if (!isCategory(name)) return { title: "Category not found" };
  const label = name === "all" ? "shoes" : `${name}'s shoes`;
  return {
    title: CATEGORIES[name],
    description: `Shop ${label} at ShoeCom: search, sort by price and find your size.`,
    // Search/sort/page variants point back at the plain category page.
    alternates: { canonical: `/products/${name}` },
    openGraph: { url: `/products/${name}` },
  };
}

/** The four category pages are known up front. */
export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((name) => ({ name }));
}

export default async function CategoriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { name } = await params;
  if (!isCategory(name)) notFound();
  const { q, sort, page } = parseCatalogParams(await searchParams);

  const { products, total, pages } = await searchProducts({
    category: name,
    q,
    sort,
    page,
  });

  const pageHref = (target: number) => {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (sort !== "newest") qs.set("sort", sort);
    if (target > 1) qs.set("page", String(target));
    const s = qs.toString();
    return `/products/${name}${s ? `?${s}` : ""}`;
  };

  return (
    <section className="py-6">
      <h1 className="mb-5 text-3xl font-semibold">{CATEGORIES[name]}</h1>

      <CatalogToolbar
        category={name}
        q={q}
        sort={sort}
        categories={Object.entries(CATEGORIES).map(([slug, label]) => ({
          slug,
          label: slug === "all" ? "All" : label.replace("Products for ", ""),
        }))}
        sorts={Object.entries(SORTS).map(([key, value]) => ({
          key,
          label: value.label,
        }))}
      />

      <p className="mt-6 text-sm text-muted-foreground" role="status">
        {total === 1 ? "1 product" : `${total} products`}
        {q ? <> for &ldquo;{q}&rdquo;</> : null}
      </p>

      {products.length > 0 ? (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((item, index) => (
            <ProductCard
              item={item}
              key={item.id}
              eager={index < 3}
              headingLevel={2}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed py-20 text-center">
          <SearchXIcon className="h-10 w-10 text-muted-foreground" />
          <div>
            <h2 className="text-lg font-semibold">No products found</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {q
                ? "Try a different search, or browse every category."
                : page > 1
                  ? "There's nothing on this page."
                  : "Nothing here yet. Check back soon."}
            </p>
          </div>
          <Link
            href="/products/all"
            className={buttonVariants({ variant: "outline" })}
          >
            View all products
          </Link>
        </div>
      )}

      <Pagination page={page} pages={pages} href={pageHref} />
    </section>
  );
}
