import { Suspense } from "react";
import { connection } from "next/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DashboardStats,
  DashboardStatsSkeleton,
} from "@/components/dashboard/DashboardStats";
import {
  RecentSales,
  RecentSalesSkeleton,
} from "@/components/dashboard/RecentSales";
import { LazyChart } from "@/components/dashboard/LazyChart";
import prisma from "@/lib/db";

const DAYS = 7;

/**
 * Revenue per UTC day for the last 7 days, summed in SQL. Days without sales
 * are filled with 0 so the chart has a point for every day. The status list
 * matches `REVENUE_STATUSES` (inlined: enum values can't be bound as text).
 */
async function getRevenueByDay() {
  // Live data, computed per request (marks this as dynamic before the clock).
  await connection();
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const since = new Date(today);
  since.setUTCDate(today.getUTCDate() - (DAYS - 1));

  const rows = await prisma.$queryRaw<{ day: Date; revenue: bigint }[]>`
    SELECT date_trunc('day', "createdAt") AS day, SUM("amount") AS revenue
    FROM "Order"
    WHERE "createdAt" >= ${since} AND "status" IN ('paid', 'fulfilled')
    GROUP BY 1
    ORDER BY 1`;

  const byDay = new Map(
    rows.map((row) => [
      row.day.toISOString().slice(0, 10),
      Number(row.revenue),
    ]),
  );
  const label = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  return Array.from({ length: DAYS }, (_, i) => {
    const day = new Date(since);
    day.setUTCDate(since.getUTCDate() + i);
    const cents = byDay.get(day.toISOString().slice(0, 10)) ?? 0;
    return { date: label.format(day), revenue: cents / 100 };
  });
}

async function RevenueChart() {
  const data = await getRevenueByDay();
  const empty = data.every((point) => point.revenue === 0);
  return empty ? (
    <p className="flex h-[400px] items-center justify-center text-sm text-muted-foreground">
      No paid orders in the last {DAYS} days.
    </p>
  ) : (
    <LazyChart data={data} />
  );
}

export default function Dashboard() {
  return (
    <>
      <h1 className="sr-only">Dashboard</h1>
      <Suspense fallback={<DashboardStatsSkeleton />}>
        <DashboardStats />
      </Suspense>

      <div className="mt-10 grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Revenue</CardTitle>
            <CardDescription>
              Paid and fulfilled orders, last {DAYS} days (UTC)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<Skeleton className="h-[400px] w-full" />}>
              <RevenueChart />
            </Suspense>
          </CardContent>
        </Card>

        <Suspense fallback={<RecentSalesSkeleton />}>
          <RecentSales />
        </Suspense>
      </div>
    </>
  );
}
