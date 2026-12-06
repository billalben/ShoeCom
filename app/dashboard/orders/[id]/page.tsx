import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import prisma from "@/lib/db";
import { updateOrderStatus } from "@/app/actions";
import { formatCurrency } from "@/lib/format";
import { formatOrderNumber } from "@/lib/pricing";
import { ORDER_ACTION_LABEL, ORDER_TRANSITIONS } from "@/lib/order-status";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/dashboard/StatusBadge";
import { OrderSummary } from "@/components/storefront/OrderSummary";

const dateTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

export const metadata = { title: "Order" };

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      items: { orderBy: { productName: "asc" } },
    },
  });
  if (!order) notFound();

  const next = ORDER_TRANSITIONS[order.status];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/orders"
          className={buttonVariants({ variant: "outline", size: "icon" })}
          aria-label="Back to orders"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-xl font-semibold tracking-tight">
          Order {formatOrderNumber(order.orderNumber)}
        </h1>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
            <CardDescription>
              Placed {dateTime.format(order.createdAt)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {order.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                This order was created before line items were recorded.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {item.productName}
                      </TableCell>
                      <TableCell>{item.size ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.lineTotal)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <div className="mt-4 ml-auto max-w-xs">
              <OrderSummary totals={{ ...order, total: order.amount }} />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
              <CardDescription>
                {next.length === 0
                  ? "This order is final."
                  : "Cancelling returns the items to stock."}
              </CardDescription>
            </CardHeader>
            {next.length > 0 ? (
              <CardContent className="flex flex-wrap gap-2">
                {next.map((to) => (
                  <form key={to} action={updateOrderStatus}>
                    <input type="hidden" name="orderId" value={order.id} />
                    <input type="hidden" name="from" value={order.status} />
                    <input type="hidden" name="to" value={to} />
                    <Button
                      type="submit"
                      size="sm"
                      variant={to === "cancelled" ? "destructive" : "default"}
                    >
                      {ORDER_ACTION_LABEL[to]}
                    </Button>
                  </form>
                ))}
              </CardContent>
            ) : null}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-medium">
                {order.user?.name ?? order.shippingName ?? "Unknown customer"}
              </p>
              <p className="text-muted-foreground">
                {order.contactEmail ?? order.user?.email ?? "No email"}
              </p>
              {order.contactPhone ? (
                <p className="text-muted-foreground">{order.contactPhone}</p>
              ) : null}
              {order.shippingLine1 ? (
                <address className="pt-2 text-muted-foreground not-italic">
                  {order.shippingName}
                  <br />
                  {order.shippingLine1}
                  {order.shippingLine2 ? <>, {order.shippingLine2}</> : null}
                  <br />
                  {[
                    order.shippingCity,
                    order.shippingState,
                    order.shippingPostalCode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  <br />
                  {order.shippingCountry}
                </address>
              ) : null}
              {order.paymentReference ? (
                <p className="pt-2 text-xs text-muted-foreground">
                  Payment: {order.paymentReference}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
