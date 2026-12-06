import prisma from "@/lib/db";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { REVENUE_STATUSES } from "@/lib/order-status";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

async function getData() {
  const data = await prisma.order.findMany({
    where: { status: { in: REVENUE_STATUSES } },
    select: {
      amount: true,
      id: true,
      contactEmail: true,
      user: {
        select: {
          name: true,
          image: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 7,
  });

  return data;
}

export async function RecentSales() {
  const data = await getData();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent sales</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-8">
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No sales yet. Paid orders will show up here.
          </p>
        ) : null}
        {data.map((item) => (
          <div className="flex items-center gap-4" key={item.id}>
            <Avatar className="hidden h-9 w-9 sm:flex">
              <AvatarImage src={item.user?.image ?? undefined} alt="" />
              <AvatarFallback>
                {(item.user?.name ?? "?").slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <Link
                href={`/dashboard/orders/${item.id}`}
                className="text-sm font-medium hover:underline"
              >
                {item.user?.name ?? "Unknown customer"}
              </Link>
              <p className="text-sm text-muted-foreground">
                {item.contactEmail ?? item.user?.email}
              </p>
            </div>
            <p className="ml-auto font-medium">
              +{formatCurrency(item.amount)}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function RecentSalesSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent sales</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-8">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-40" />
            </div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
