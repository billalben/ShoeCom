import prisma from "@/lib/db";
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
import { formatCurrency, formatDate } from "@/lib/format";
import { formatOrderNumber } from "@/lib/pricing";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";
import { ListToolbar } from "@/components/dashboard/ListToolbar";
import { OrderStatusBadge } from "@/components/dashboard/StatusBadge";
import { Pagination } from "@/components/Pagination";
import { listHref, pageWindow, parseListParams } from "@/lib/admin-list";
import type { Prisma } from "@/lib/generated/prisma/client";
import Link from "next/link";

const SORTS = [
  { value: "newest", label: "Newest", orderBy: { createdAt: "desc" } },
  { value: "oldest", label: "Oldest", orderBy: { createdAt: "asc" } },
  {
    value: "amount-desc",
    label: "Amount: high to low",
    orderBy: { amount: "desc" },
  },
  {
    value: "amount-asc",
    label: "Amount: low to high",
    orderBy: { amount: "asc" },
  },
] as const satisfies readonly {
  value: string;
  label: string;
  orderBy: Prisma.OrderOrderByWithRelationInput;
}[];

const STATUSES = (["pending", "paid", "fulfilled", "cancelled"] as const).map(
  (value) => ({ value, label: ORDER_STATUS_LABEL[value] }),
);

/** "SC-000123", "sc-123" or "123" -> 123. */
function orderNumberFrom(q: string) {
  const match = /^(?:sc-?)?0*(\d{1,9})$/i.exec(q);
  return match ? Number(match[1]) : undefined;
}

export const metadata = { title: "Orders" };

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseListParams(await searchParams, SORTS, STATUSES);
  const orderNumber = orderNumberFrom(params.q);
  const where: Prisma.OrderWhereInput = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.q
      ? {
          OR: [
            ...(orderNumber !== undefined ? [{ orderNumber }] : []),
            { contactEmail: { contains: params.q, mode: "insensitive" } },
            { user: { name: { contains: params.q, mode: "insensitive" } } },
            { user: { email: { contains: params.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const total = await prisma.order.count({ where });
  const { page, pages, skip, take } = pageWindow(params.page, total);
  const rows = await prisma.order.findMany({
    where,
    orderBy: [
      SORTS.find((sort) => sort.value === params.sort)!.orderBy,
      { id: "asc" },
    ],
    skip,
    take,
    select: {
      amount: true,
      createdAt: true,
      status: true,
      id: true,
      orderNumber: true,
      contactEmail: true,
      user: { select: { name: true, email: true } },
    },
  });
  const filtered = Boolean(params.q || params.status);

  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">Orders</h1>
      <Card className="mt-5">
        <CardHeader>
          <CardTitle>All orders</CardTitle>
          <CardDescription>
            {total} {total === 1 ? "order" : "orders"}
            {filtered ? (total === 1 ? " matches" : " match") : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ListToolbar
            action="/dashboard/orders"
            label="Search orders"
            placeholder="Order number, customer name or email"
            q={params.q}
            sort={params.sort}
            sorts={SORTS}
            status={params.status}
            statuses={STATUSES}
          />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead className="hidden sm:table-cell">Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center">
                    {filtered ? (
                      <>
                        <p className="font-medium">No orders match.</p>
                        <Link
                          href="/dashboard/orders"
                          className="text-sm text-primary hover:underline"
                        >
                          Clear search and filters
                        </Link>
                      </>
                    ) : (
                      <p className="font-medium">
                        No orders yet. They show up here once customers check
                        out.
                      </p>
                    )}
                  </TableCell>
                </TableRow>
              ) : null}
              {rows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/orders/${item.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {formatOrderNumber(item.orderNumber)}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <p className="font-medium">
                      {item.user?.name ?? "Unknown customer"}
                    </p>
                    <p className="hidden text-sm text-muted-foreground md:block">
                      {item.contactEmail ?? item.user?.email}
                    </p>
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {formatDate(item.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(item.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            pages={pages}
            href={(target) => listHref("/dashboard/orders", params, target)}
            className="mt-2"
          />
        </CardContent>
      </Card>
    </>
  );
}
