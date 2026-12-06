import { toggleBannerActive } from "@/app/actions";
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
import { ListToolbar } from "@/components/dashboard/ListToolbar";
import { Pagination } from "@/components/Pagination";
import { listHref, pageWindow, parseListParams } from "@/lib/admin-list";
import type { Prisma } from "@/lib/generated/prisma/client";

const SORTS = [
  {
    value: "order",
    label: "Display order",
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  },
  { value: "newest", label: "Newest", orderBy: [{ createdAt: "desc" }] },
  { value: "title", label: "Title A–Z", orderBy: [{ title: "asc" }] },
] as const satisfies readonly {
  value: string;
  label: string;
  orderBy: Prisma.BannerOrderByWithRelationInput[];
}[];

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "hidden", label: "Hidden" },
] as const;

export const metadata = { title: "Banners" };

export default async function BannerRoute({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseListParams(await searchParams, SORTS, STATUSES);
  const where: Prisma.BannerWhereInput = {
    ...(params.status ? { isActive: params.status === "active" } : {}),
    ...(params.q ? { title: { contains: params.q, mode: "insensitive" } } : {}),
  };

  const total = await prisma.banner.count({ where });
  const { page, pages, skip, take } = pageWindow(params.page, total);
  const rows = await prisma.banner.findMany({
    where,
    orderBy: [
      ...SORTS.find((sort) => sort.value === params.sort)!.orderBy,
      { id: "asc" },
    ],
    skip,
    take,
  });
  const filtered = Boolean(params.q || params.status);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight">Banners</h1>
        <Link
          href="/dashboard/banner/create"
          className={buttonVariants({ className: "flex gap-x-2" })}
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Add Banner</span>
        </Link>
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Homepage banners</CardTitle>
          <CardDescription>
            {total} {total === 1 ? "banner" : "banners"}
            {filtered ? (total === 1 ? " matches" : " match") : ""}. Active
            banners show on the homepage, lowest order first.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ListToolbar
            action="/dashboard/banner"
            label="Search banners"
            placeholder="Search by title"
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
                <TableHead>Title</TableHead>
                <TableHead className="hidden md:table-cell">Link</TableHead>
                <TableHead className="hidden md:table-cell">Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-end">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center">
                    {filtered ? (
                      <>
                        <p className="font-medium">No banners match.</p>
                        <Link
                          href="/dashboard/banner"
                          className="text-sm text-primary hover:underline"
                        >
                          Clear search and filters
                        </Link>
                      </>
                    ) : (
                      <>
                        <p className="font-medium">No banners yet.</p>
                        <Link
                          href="/dashboard/banner/create"
                          className="text-sm text-primary hover:underline"
                        >
                          Add a banner for the homepage
                        </Link>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ) : null}
              {rows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="hidden sm:table-cell">
                    <Image
                      alt=""
                      src={item.imageString}
                      width={64}
                      height={64}
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                  </TableCell>
                  <TableCell className="font-medium">{item.title}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {item.linkUrl ?? "—"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {item.sortOrder}
                  </TableCell>
                  <TableCell>
                    <form action={toggleBannerActive}>
                      <input type="hidden" name="bannerId" value={item.id} />
                      <Button
                        type="submit"
                        size="sm"
                        variant={item.isActive ? "secondary" : "outline"}
                        // Starts with the visible text so voice control users
                        // can say what they see.
                        aria-label={
                          item.isActive
                            ? `Active: hide banner ${item.title}`
                            : `Hidden: show banner ${item.title}`
                        }
                        title={
                          item.isActive ? "Click to hide" : "Click to show"
                        }
                      >
                        {item.isActive ? "Active" : "Hidden"}
                      </Button>
                    </form>
                  </TableCell>
                  <TableCell className="text-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Actions for ${item.title}`}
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
                            <Link
                              href={`/dashboard/banner/${item.id}/delete`}
                            />
                          }
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            pages={pages}
            href={(target) => listHref("/dashboard/banner", params, target)}
            className="mt-2"
          />
        </CardContent>
      </Card>
    </>
  );
}
