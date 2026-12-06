"use client";

import Form from "next/form";
import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Search box, sort menu and category chips for /products/<category>. Uses
 * next/form, so submitting updates the URL with client-side navigation.
 */
export function CatalogToolbar({
  category,
  categories,
  sorts,
  q,
  sort,
}: {
  category: string;
  categories: { slug: string; label: string }[];
  sorts: { key: string; label: string }[];
  q: string;
  sort: string;
}) {
  const query = (next: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (sort !== "newest") params.set("sort", sort);
    const qs = params.toString();
    return `/products/${next}${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <Form
        action={`/products/${category}`}
        role="search"
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="relative flex-1">
          <label htmlFor="catalog-q" className="sr-only">
            Search products
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="catalog-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search shoes"
            className="pl-9"
            maxLength={80}
          />
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="catalog-sort"
            className="text-sm text-muted-foreground"
          >
            Sort
          </label>
          <select
            id="catalog-sort"
            name="sort"
            defaultValue={sort}
            // Apply the new order straight away.
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
            className="h-9 rounded-md border bg-transparent px-3 text-sm"
          >
            {sorts.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="submit" className={buttonVariants({ size: "sm" })}>
            Search
          </button>
        </div>
      </Form>

      <nav aria-label="Categories" className="flex flex-wrap gap-2">
        {categories.map((item) => (
          <Link
            key={item.slug}
            href={query(item.slug)}
            aria-current={item.slug === category ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              item.slug === category
                ? "border-primary bg-primary text-primary-foreground"
                : "hover:bg-muted",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
