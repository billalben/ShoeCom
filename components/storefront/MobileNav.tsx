"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon, ShoppingBagIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SignOutButton } from "@/components/auth/AuthForms";
import { cn } from "@/lib/utils";
import { navbarLinks } from "./NavbarLinks";

/** Hamburger + drawer with every category, the bag and account links (< md). */
export function MobileNav({
  user,
  bagCount,
}: {
  user: { name: string } | null;
  bagCount: number;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const close = () => setOpen(false);

  const linkClass = (active: boolean) =>
    cn(
      "rounded-md px-3 py-2.5 text-base font-medium hover:bg-muted",
      active ? "text-foreground" : "text-muted-foreground",
    );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="mr-2 md:hidden"
            aria-label="Open menu"
          />
        }
      >
        <MenuIcon className="h-6 w-6" />
      </SheetTrigger>
      <SheetContent side="left" className="w-72">
        <SheetHeader>
          <SheetTitle>
            Shoe<span className="text-primary">Com</span>
          </SheetTitle>
        </SheetHeader>
        <nav aria-label="Mobile" className="flex flex-col gap-1 px-2">
          {navbarLinks.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onClick={close}
              aria-current={pathname === item.href ? "page" : undefined}
              className={linkClass(pathname === item.href)}
            >
              {item.name}
            </Link>
          ))}
          <div className="my-2 border-t" />
          {user ? (
            <>
              <Link
                href="/bag"
                onClick={close}
                className={cn(
                  linkClass(pathname === "/bag"),
                  "flex items-center gap-2",
                )}
              >
                <ShoppingBagIcon className="h-5 w-5" /> Bag ({bagCount})
              </Link>
              <SignOutButton className={cn(linkClass(false), "text-left")} />
            </>
          ) : (
            <>
              <Link
                href="/sign-in"
                onClick={close}
                className={linkClass(false)}
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                onClick={close}
                className={linkClass(false)}
              >
                Create account
              </Link>
            </>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
