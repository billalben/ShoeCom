import { ProductCard } from "@/components/storefront/ProductCard";
import prisma from "@/lib/db";
import { notFound } from "next/navigation";
import { ProductStatus } from "@/lib/generated/prisma/client";

async function fetchProductsByCategory(
  category: "all" | "men" | "women" | "kids",
) {
  const whereClause =
    category === "all"
      ? { status: ProductStatus.published }
      : { status: ProductStatus.published, category };

  const data = await prisma.product.findMany({
    select: {
      id: true,
      slug: true,
      compareAtPrice: true,
      name: true,
      images: true,
      price: true,
      description: true,
    },
    where: whereClause,
    orderBy: { createdAt: "desc" },
  });

  return data;
}

async function getData(productCategory: string) {
  const categoryTitleMap: { [key: string]: string } = {
    all: "All Products",
    men: "Products for Men",
    women: "Products for Women",
    kids: "Products for Kids",
  };

  const title = categoryTitleMap[productCategory];
  if (!title) return notFound();

  const data = await fetchProductsByCategory(
    productCategory as "all" | "men" | "women" | "kids",
  );

  return { title, data };
}

export default async function CategoriesPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  const { data, title } = await getData(name);
  return (
    <section>
      <h1 className="my-5 text-3xl font-semibold">{title}</h1>
      <div className="relative grid min-h-[500px] gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.length > 0 ? (
          data.map((item) => <ProductCard item={item} key={item.id} />)
        ) : (
          <p className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            No products found
          </p>
        )}
      </div>
    </section>
  );
}
