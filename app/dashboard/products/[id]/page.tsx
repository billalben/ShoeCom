import { EditForm } from "@/components/dashboard/EditForm";
import prisma from "@/lib/db";
import { notFound } from "next/navigation";
import { bySize } from "@/lib/format";

async function getData(productId: string) {
  const data = await prisma.product.findUnique({
    where: {
      id: productId,
    },
    include: {
      variants: {
        select: { size: true, stock: true },
      },
    },
  });

  if (!data) return notFound();

  return { ...data, variants: data.variants.sort(bySize) };
}

export default async function EditRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getData(id);
  return <EditForm data={data} />;
}
