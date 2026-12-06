import prisma from "@/lib/db";
import { productCardSelect } from "@/lib/catalog";
import { LoadingProductCard, ProductCard } from "./ProductCard";
import { Suspense } from "react";
import Link from "next/link";

async function getData() {
  const data = await prisma.product.findMany({
    where: {
      status: "published",
      isFeatured: true,
    },
    select: productCardSelect,
    orderBy: {
      createdAt: "desc",
    },
    take: 3,
  });

  return data;
}

export function FeaturedProducts() {
  return (
    <>
      <h2 className="pb-2 text-2xl font-extrabold tracking-tight">
        Featured Items
      </h2>
      <Suspense fallback={<LoadingRows />}>
        <LoadFeaturedProducts />
      </Suspense>
    </>
  );
}

async function LoadFeaturedProducts() {
  const data = await getData();

  if (data.length === 0) {
    return (
      <div className="mt-5 rounded-lg border border-dashed py-12 text-center">
        <p className="text-muted-foreground">No featured shoes right now.</p>
        <Link
          href="/products/all"
          className="mt-2 inline-block text-sm font-semibold text-primary hover:underline"
        >
          Browse the full catalog &rarr;
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((item) => (
        <ProductCard key={item.id} item={item} />
      ))}
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <LoadingProductCard />
      <LoadingProductCard />
      <LoadingProductCard />
    </div>
  );
}
