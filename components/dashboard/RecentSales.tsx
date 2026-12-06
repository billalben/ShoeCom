import prisma from "@/lib/db";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";

async function getData() {
  const data = await prisma.order.findMany({
    where: { status: { in: ["paid", "fulfilled"] } },
    select: {
      amount: true,
      id: true,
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
        {data.map((item) => (
          <div className="flex items-center gap-4" key={item.id}>
            <Avatar className="hidden h-9 w-9 sm:flex">
              <AvatarImage
                src={item.user?.image ?? undefined}
                alt="Avatar Image"
              />
              <AvatarFallback>
                {(item.user?.name ?? "?").slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <p className="text-sm font-medium">
                {item.user?.name ?? "Unknown customer"}
              </p>
              <p className="text-sm text-muted-foreground">
                {item.user?.email}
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
