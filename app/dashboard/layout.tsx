import type { Metadata } from "next";
import { requireAdmin } from "@/lib/session";
import { SignOutButton } from "@/components/auth/AuthForms";
import { DashboardNavigation } from "@/components/dashboard/DashboardNavigation";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { CircleUser, MenuIcon } from "lucide-react";
import { Suspense } from "react";
import { ActionNotice } from "@/components/dashboard/ActionNotice";
import { NextSSRPlugin } from "@uploadthing/react/next-ssr-plugin";
import { extractRouterConfig } from "uploadthing/server";
import { ourFileRouter } from "@/app/api/uploadthing/core";

/**
 * The admin check runs before anything renders: a blocking auth gate is what
 * we want here, so this segment opts out of instant-navigation validation.
 * Every dashboard page is per-request anyway (nothing here is cached).
 */
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · ShoeCom admin" },
  // Admin pages are behind sign-in, but say so explicitly too.
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col px-4 sm:px-6 lg:px-8">
      <header className="sticky top-0 flex h-16 items-center justify-between gap-4 border-b bg-white">
        <nav className="hidden font-medium md:flex md:flex-row md:items-center md:gap-5 md:text-sm lg:gap-6">
          <DashboardNavigation />
        </nav>

        <Sheet>
          <SheetTrigger
            render={
              <Button
                className="shrink-0 md:hidden"
                variant="outline"
                size="icon"
                aria-label="Open dashboard menu"
              />
            }
          >
            <MenuIcon className="h-5 w-5" />
          </SheetTrigger>
          <SheetContent side="left">
            <nav className="mt-5 flex flex-col gap-6 text-lg font-medium">
              <SheetHeader>
                <SheetTitle>Dashboard</SheetTitle>
                <SheetDescription>Manage your store</SheetDescription>
              </SheetHeader>
              <DashboardNavigation />
            </nav>
          </SheetContent>
        </Sheet>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="secondary"
                size="icon"
                className="rounded-full"
                aria-label="Account menu"
              />
            }
          >
            <CircleUser className="h-5 w-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={<SignOutButton className="w-full text-left" />}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      {/* Upload routes are admin-only, so their config ships only here. */}
      <NextSSRPlugin routerConfig={extractRouterConfig(ourFileRouter)} />
      <main className="my-5">{children}</main>
      <Suspense fallback={null}>
        <ActionNotice />
      </Suspense>
    </div>
  );
}
