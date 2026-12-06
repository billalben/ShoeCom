import { FeaturedProducts } from "@/components/storefront/FeaturedProducts";
import { ImageSlider } from "@/components/storefront/ImageSlider";
import prisma from "@/lib/db";

import { StarIcon } from "lucide-react";
import { notFound, permanentRedirect } from "next/navigation";
import { AddToBagForm } from "@/components/storefront/AddToBagForm";
import { bySize } from "@/lib/format";
import { Price } from "@/components/storefront/Price";

async function getData(slug: string) {
  // Drafts and archived products are not public, even by direct link.
  const data = await prisma.product.findFirst({
    where: {
      slug,
      status: "published",
    },
    select: {
      price: true,
      compareAtPrice: true,
      images: true,
      description: true,
      name: true,
      id: true,
      slug: true,
      variants: { select: { id: true, size: true, stock: true } },
    },
  });

  if (!data) {
    // Links from before slugs existed used the product id: send them on.
    const legacy = await prisma.product.findFirst({
      where: { id: slug, status: "published" },
      select: { slug: true },
    });
    if (legacy) permanentRedirect(`/product/${legacy.slug}`);
    notFound();
  }

  return data;
}

export default async function ProductRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getData(slug);

  return (
    <>
      <div className="grid items-start gap-6 py-6 md:grid-cols-2 lg:gap-x-16">
        <ImageSlider images={data.images} />

        <div>
          <h1 className="text-3xl font-extrabold tracking-wide text-gray-900 uppercase">
            {data.name}
          </h1>
          <p className="mt-3 text-2xl text-gray-900">
            <Price price={data.price} compareAtPrice={data.compareAtPrice} />
          </p>
          <div className="mt-3 flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, index) => (
              <StarIcon
                key={index}
                className="h-5 w-5 fill-yellow-400 text-yellow-400"
              />
            ))}
          </div>
          <p className="mt-6 text-base text-gray-700">{data.description}</p>

          <AddToBagForm
            slug={data.slug}
            variants={[...data.variants].sort(bySize)}
          />
        </div>
      </div>

      <div className="mt-16">
        <FeaturedProducts />
      </div>
    </>
  );
}
