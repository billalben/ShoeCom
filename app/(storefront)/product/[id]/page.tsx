import { ShoppingBagButton } from "@/components/SubmitButtons";
import { FeaturedProducts } from "@/components/storefront/FeaturedProducts";
import { ImageSlider } from "@/components/storefront/ImageSlider";
import prisma from "@/lib/db";

import { StarIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { addItem } from "@/app/actions";
import { formatCurrency } from "@/lib/format";

async function getData(productId: string) {
  // Drafts and archived products are not public, even by direct link.
  const data = await prisma.product.findFirst({
    where: {
      id: productId,
      status: "published",
    },
    select: {
      price: true,
      images: true,
      description: true,
      name: true,
      id: true,
    },
  });

  if (!data) return notFound();

  return data;
}

export default async function ProductIdRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getData(id);
  const addProductToShoppingCart = addItem.bind(null, data.id);

  return (
    <>
      <div className="grid items-start gap-6 py-6 md:grid-cols-2 lg:gap-x-16">
        <ImageSlider images={data.images} />

        <div>
          <h1 className="text-3xl font-extrabold tracking-wide text-gray-900 uppercase">
            {data.name}
          </h1>
          <p className="mt-3 text-2xl text-gray-900">
            {formatCurrency(data.price)}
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

          <form action={addProductToShoppingCart}>
            <ShoppingBagButton />
          </form>
        </div>
      </div>

      <div className="mt-16">
        <FeaturedProducts />
      </div>
    </>
  );
}
