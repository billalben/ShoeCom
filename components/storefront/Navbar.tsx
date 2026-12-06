import Link from "next/link";
import { NavbarLinks } from "./NavbarLinks";
import { MobileNav } from "./MobileNav";
import { ShoppingBagIcon } from "lucide-react";
import { UserDropdown } from "./UserDropdown";
import { buttonVariants } from "@/components/ui/button";
import { cartCount } from "@/lib/cart";
import { getCurrentUser } from "@/lib/session";

export async function Navbar() {
  const user = await getCurrentUser();

  // Signed-out visitors have no cart: skip the Redis round-trip.
  const total = user ? await cartCount(user.id) : 0;

  return (
    <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
      <div className="flex items-center">
        <MobileNav user={user} bagCount={total} />
        <Link href="/">
          <h1 className="text-xl font-bold text-black lg:text-3xl">
            Shoe<span className="text-primary">Com</span>
          </h1>
        </Link>
        <NavbarLinks />
      </div>

      <div className="flex items-center">
        {user ? (
          <>
            <Link
              href="/bag"
              className="group mr-2 flex items-center p-2"
              aria-label={`Bag, ${total} ${total === 1 ? "item" : "items"}`}
            >
              <ShoppingBagIcon className="h-6 w-6 text-gray-400 group-hover:text-gray-500" />
              <span className="ml-2 text-sm font-medium text-gray-700 group-hover:text-gray-800">
                {total}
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
        ) : (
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
        )}
      </div>
    </nav>
  );
}
