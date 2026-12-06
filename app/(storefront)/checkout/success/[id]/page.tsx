import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import prisma from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatOrderNumber } from "@/lib/pricing";
import { buttonVariants } from "@/components/ui/button";
import { OrderLines } from "@/components/storefront/OrderLines";
import { OrderSummary } from "@/components/storefront/OrderSummary";

export const metadata = { title: "Order confirmed" };

export default async function OrderSuccessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser(`/checkout/success/${id}`);

  // Only the customer who placed it can see an order.
  const order = await prisma.order.findFirst({
    where: { id, userId: user.id },
    include: {
      items: { include: { product: { select: { images: true } } } },
    },
  });
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl py-12">
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
        <h1 className="mt-4 text-2xl font-bold">Thank you for your order!</h1>
        <p className="mt-2 text-muted-foreground">
          Order number{" "}
          <span className="font-semibold text-foreground">
            {formatOrderNumber(order.orderNumber)}
          </span>
        </p>
        {order.contactEmail ? (
          <p className="mt-1 text-sm text-muted-foreground">
            We&apos;ll send updates to {order.contactEmail}.
          </p>
        ) : null}
      </div>

      <section className="mt-10 rounded-md border p-4">
        <h2 className="font-semibold">Items</h2>
        <OrderLines
          lines={order.items.map((item) => ({
            key: item.id,
            name: item.productName,
            size: item.size,
            quantity: item.quantity,
            lineTotal: item.lineTotal,
            image: item.product?.images[0],
          }))}
        />
        <div className="mt-2 border-t pt-4">
          <OrderSummary totals={{ ...order, total: order.amount }} />
        </div>
      </section>

      {order.shippingLine1 ? (
        <section className="mt-6 rounded-md border p-4 text-sm">
          <h2 className="mb-2 font-semibold">Shipping to</h2>
          <address className="text-muted-foreground not-italic">
            {order.shippingName}
            <br />
            {order.shippingLine1}
            {order.shippingLine2 ? <>, {order.shippingLine2}</> : null}
            <br />
            {[order.shippingCity, order.shippingState, order.shippingPostalCode]
              .filter(Boolean)
              .join(", ")}
            <br />
            {order.shippingCountry}
          </address>
        </section>
      ) : null}

      <div className="mt-8 text-center">
        <Link href="/products/all" className={buttonVariants()}>
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
