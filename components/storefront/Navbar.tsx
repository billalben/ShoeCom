import Link from "next/link";
import { NavbarLinks } from "./NavbarLinks";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { ShoppingBagIcon } from "lucide-react";
import { UserDropdown } from "./UserDropdown";
import { buttonVariants } from "@/components/ui/button";
import {
  LoginLink,
  RegisterLink,
} from "@kinde-oss/kinde-auth-nextjs/components";
import { Cart } from "@/lib/types";
import { redis } from "@/lib/redis";

export async function Navbar() {
  const { getUser } = getKindeServerSession();
  const user = await getUser();

  const cart: Cart | null = await redis.get(`cart-${user?.id}`);

  const total = cart?.items.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return (
    <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
      <div className="flex items-center">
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
            <Link href="/bag" className="group mr-2 flex items-center p-2">
              <ShoppingBagIcon className="h-6 w-6 text-gray-400 group-hover:text-gray-500" />
              <span className="ml-2 text-sm font-medium text-gray-700 group-hover:text-gray-800">
                {total}
              </span>
            </Link>

            <UserDropdown
              email={user.email as string}
              name={user.given_name as string}
              userImage={
                user.picture ?? `https://avatar.vercel.sh/${user.given_name}`
              }
            />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-end gap-2">
            <LoginLink
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Sign in
            </LoginLink>
            <span className="h-6 w-px bg-gray-200"></span>
            <RegisterLink
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Create Account
            </RegisterLink>
          </div>
        )}
      </div>
    </nav>
  );
}
