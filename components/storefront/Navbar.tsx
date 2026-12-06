import { cache, Suspense } from "react";
import Link from "next/link";
import { MenuIcon, ShoppingBagIcon } from "lucide-react";
import { NavbarLinks, NavbarLinksList } from "./NavbarLinks";
import { MobileNav } from "./MobileNav";
import { UserDropdown } from "./UserDropdown";
import { buttonVariants } from "@/components/ui/button";
import { cartCount } from "@/lib/cart";
import { getCurrentUser } from "@/lib/session";

/** Session + bag count, read once per request for both navbar slots. */
const getNavState = cache(async () => {
  const user = await getCurrentUser();
  // Signed-out visitors have no cart: skip the Redis round-trip.
  const bagCount = user ? await cartCount(user.id) : 0;
  return { user, bagCount };
});

/**
 * The logo and links are part of the prerendered shell. The parts that need
 * the session (account menu, bag count, drawer links) stream in behind
 * Suspense, so they don't hold up the rest of the page.
 */
export function Navbar() {
  return (
    <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
      <div className="flex items-center">
        <Suspense fallback={<MenuButtonPlaceholder />}>
          <MobileNavSlot />
        </Suspense>
        <Link href="/">
          <span className="text-xl font-bold text-black lg:text-3xl">
            Shoe<span className="text-primary">Com</span>
          </span>
        </Link>
        <Suspense fallback={<NavbarLinksList pathname={null} />}>
          <NavbarLinks />
        </Suspense>
      </div>

      <div className="flex items-center">
        <Suspense fallback={<div className="h-10 w-24" aria-hidden="true" />}>
          <AccountSlot />
        </Suspense>
      </div>
    </nav>
  );
}

async function MobileNavSlot() {
  const { user, bagCount } = await getNavState();
  return <MobileNav user={user} bagCount={bagCount} />;
}

/** Same size and place as the drawer button, so nothing shifts. */
function MenuButtonPlaceholder() {
  return (
    <span
      className="mr-2 inline-flex size-9 items-center justify-center text-muted-foreground md:hidden"
      aria-hidden="true"
    >
      <MenuIcon className="h-6 w-6" />
    </span>
  );
}

async function AccountSlot() {
  const { user, bagCount } = await getNavState();

  if (!user) {
    return (
      <div className="hidden flex-1 items-center justify-end gap-2 sm:flex">
        <Link
          href="/sign-in"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Sign in
        </Link>
        <span className="h-6 w-px bg-gray-200"></span>
        <Link
          href="/sign-up"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Create Account
        </Link>
      </div>
    );
  }

  return (
    <>
      <Link
        href="/bag"
        className="group mr-2 flex items-center p-2"
        aria-label={`Bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`}
      >
        <ShoppingBagIcon className="h-6 w-6 text-gray-400 group-hover:text-gray-500" />
        <span className="ml-2 text-sm font-medium text-gray-700 group-hover:text-gray-800">
          {bagCount}
        </span>
      </Link>

      <UserDropdown
        email={user.email}
        name={user.name}
        userImage={
          user.image ??
          `https://avatar.vercel.sh/${encodeURIComponent(user.name)}`
        }
      />
    </>
  );
}
