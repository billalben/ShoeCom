import prisma from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, PartyPopper, ShoppingBag, User2 } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { REVENUE_STATUSES } from "@/lib/order-status";

async function getData() {
  // Counted in the database: nothing here loads rows into memory.
  const [users, products, published, sales] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.product.count({ where: { status: "published" } }),
    prisma.order.aggregate({
      where: { status: { in: REVENUE_STATUSES } },
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  return {
    users,
    products,
    published,
    revenue: sales._sum.amount ?? 0,
    orders: sales._count,
  };
}

const STATS = [
  { title: "Total Revenue", icon: DollarSign, color: "text-green-500" },
  { title: "Sales", icon: ShoppingBag, color: "text-blue-500" },
  { title: "Products", icon: PartyPopper, color: "text-indigo-500" },
  { title: "Customers", icon: User2, color: "text-orange-500" },
];

function StatCard({
  index,
  value,
  note,
}: {
  index: number;
  value: React.ReactNode;
  note: React.ReactNode;
}) {
  const { title, icon: Icon, color } = STATS[index];
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>{title}</CardTitle>
        <Icon className={`h-4 w-4 ${color}`} aria-hidden="true" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-xs text-muted-foreground">{note}</div>
      </CardContent>
    </Card>
  );
}

export async function DashboardStats() {
  const { users, products, published, revenue, orders } = await getData();

  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
      <StatCard
        index={0}
        value={formatCurrency(revenue)}
        note="Paid and fulfilled orders"
      />
      <StatCard
        index={1}
        value={orders}
        note={
          orders === 1 ? "Paid or fulfilled order" : "Paid or fulfilled orders"
        }
      />
      <StatCard index={2} value={products} note={`${published} published`} />
      <StatCard index={3} value={users} note="Signed-up accounts" />
    </div>
  );
}

export function DashboardStatsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
      {STATS.map((_, index) => (
        <StatCard
          key={index}
          index={index}
          value={<Skeleton className="h-8 w-24" />}
          note={<Skeleton className="mt-1 h-3 w-32" />}
        />
      ))}
    </div>
  );
}
