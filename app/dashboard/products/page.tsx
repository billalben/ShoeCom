import prisma from "@/lib/db";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MoreHorizontal, PlusCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/format";
import { ListToolbar } from "@/components/dashboard/ListToolbar";
import { Pagination } from "@/components/Pagination";
import {
  PRODUCT_STATUS_LABEL,
  ProductStatusBadge,
} from "@/components/dashboard/StatusBadge";
import { listHref, pageWindow, parseListParams } from "@/lib/admin-list";
import type { Prisma } from "@/lib/generated/prisma/client";

const SORTS = [
  { value: "newest", label: "Newest", orderBy: { createdAt: "desc" } },
  { value: "oldest", label: "Oldest", orderBy: { createdAt: "asc" } },
  { value: "name", label: "Name A–Z", orderBy: { name: "asc" } },
  {
    value: "price-asc",
    label: "Price: low to high",
    orderBy: { price: "asc" },
  },
  {
    value: "price-desc",
    label: "Price: high to low",
    orderBy: { price: "desc" },
  },
] as const satisfies readonly {
  value: string;
  label: string;
  orderBy: Prisma.ProductOrderByWithRelationInput;
}[];

const STATUSES = (["draft", "published", "archived"] as const).map((value) => ({
  value,
  label: PRODUCT_STATUS_LABEL[value],
}));

export const metadata = { title: "Products" };

export default async function ProductsRoute({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseListParams(await searchParams, SORTS, STATUSES);
  const where: Prisma.ProductWhereInput = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.q
      ? {
          OR: [
            { name: { contains: params.q, mode: "insensitive" } },
            { sku: { contains: params.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await prisma.product.count({ where });
  const { page, pages, skip, take } = pageWindow(params.page, total);
  const rows = await prisma.product.findMany({
    where,
    orderBy: [
      SORTS.find((sort) => sort.value === params.sort)!.orderBy,
      { id: "asc" },
    ],
    skip,
    take,
    select: {
      id: true,
      name: true,
      sku: true,
      status: true,
      price: true,
      images: true,
      createdAt: true,
      variants: { select: { stock: true } },
    },
  });
  const filtered = Boolean(params.q || params.status);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight">Products</h1>
        <Link
          href="/dashboard/products/create"
          className={buttonVariants({ className: "flex items-center gap-x-2" })}
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Add Product</span>
        </Link>
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>All products</CardTitle>
          <CardDescription>
            {total} {total === 1 ? "product" : "products"}
            {filtered ? (total === 1 ? " matches" : " match") : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ListToolbar
            action="/dashboard/products"
            label="Search products"
            placeholder="Search by name or SKU"
            q={params.q}
            sort={params.sort}
            sorts={SORTS}
            status={params.status}
            statuses={STATUSES}
          />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="hidden sm:table-cell">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="hidden md:table-cell">Stock</TableHead>
                <TableHead className="hidden lg:table-cell">Created</TableHead>
                <TableHead className="text-end">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center">
                    {filtered ? (
                      <>
                        <p className="font-medium">No products match.</p>
                        <Link
                          href="/dashboard/products"
                          className="text-sm text-primary hover:underline"
                        >
                          Clear search and filters
                        </Link>
                      </>
                    ) : (
                      <>
                        <p className="font-medium">No products yet.</p>
                        <Link
                          href="/dashboard/products/create"
                          className="text-sm text-primary hover:underline"
                        >
                          Add your first product
                        </Link>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ) : null}
              {rows.map((item) => {
                const stock = item.variants.reduce(
                  (sum, variant) => sum + variant.stock,
                  0,
                );
                return (
                  <TableRow key={item.id}>
                    <TableCell className="hidden sm:table-cell">
                      {item.images[0] ? (
                        <Image
                          alt=""
                          src={item.images[0]}
                          height={64}
                          width={64}
                          className="h-16 w-16 rounded-md object-cover"
                        />
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/dashboard/products/${item.id}`}
                        className="font-medium hover:underline"
                      >
                        {item.name}
                      </Link>
                      {item.sku ? (
                        <p className="text-xs text-muted-foreground">
                          {item.sku}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <ProductStatusBadge status={item.status} />
                    </TableCell>
                    <TableCell>{formatCurrency(item.price)}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {item.variants.length === 0 ? (
                        <span className="text-muted-foreground">No sizes</span>
                      ) : (
                        <span className={stock === 0 ? "text-red-600" : ""}>
                          {stock} in {item.variants.length} sizes
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {formatDate(item.createdAt)}
                    </TableCell>
                    <TableCell className="text-end">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label={`Actions for ${item.name}`}
                            />
                          }
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuGroup>
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          </DropdownMenuGroup>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            render={
                              <Link href={`/dashboard/products/${item.id}`} />
                            }
                          >
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            render={
                              <Link
                                href={`/dashboard/products/${item.id}/delete`}
                              />
                            }
                          >
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            pages={pages}
            href={(target) => listHref("/dashboard/products", params, target)}
            className="mt-2"
          />
        </CardContent>
      </Card>
    </>
  );
}
