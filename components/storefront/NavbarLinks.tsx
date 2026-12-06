"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const navbarLinks = [
  {
    id: 0,
    name: "Home",
    href: "/",
  },
  {
    id: 1,
    name: "All Products",
    href: "/products/all",
  },
  {
    id: 2,
    name: "Men",
    href: "/products/men",
  },
  {
    id: 3,
    name: "Women",
    href: "/products/women",
  },
  {
    id: 4,
    name: "Kids",
    href: "/products/kids",
  },
];

export function NavbarLinks() {
  return <NavbarLinksList pathname={usePathname()} />;
}

/** The links; `pathname` null (while prerendering) marks none as current. */
export function NavbarLinksList({ pathname }: { pathname: string | null }) {
  const location = pathname;

  return (
    <nav
      aria-label="Main"
      className="ml-8 hidden md:flex md:items-center md:justify-center md:gap-x-2"
    >
      {navbarLinks.map((item) => (
        <Link
          href={item.href}
          key={item.id}
          aria-current={location === item.href ? "page" : undefined}
          className={cn(
            location === item.href
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground",
            "p-2 font-medium",
          )}
        >
          {item.name}
        </Link>
      ))}
    </nav>
  );
}
