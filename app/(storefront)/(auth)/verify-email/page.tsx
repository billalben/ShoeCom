import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { FormMessage } from "@/components/auth/FormField";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Verify email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const user = await getCurrentUser();
  const verified = !error && user?.emailVerified;

  return (
    <AuthCard title={verified ? "Email verified" : "Verify your email"}>
      <div className="flex flex-col gap-4">
        {verified ? (
          <FormMessage tone="success">
            Thanks, {user.name}. Your account is ready.
          </FormMessage>
        ) : (
          <FormMessage tone="error">
            This verification link is invalid or has expired. Sign in to get a
            new one.
          </FormMessage>
        )}
        <Link
          href={verified ? "/" : "/sign-in"}
          className={buttonVariants({ className: "w-full" })}
        >
          {verified ? "Start shopping" : "Sign in"}
        </Link>
      </div>
    </AuthCard>
  );
}
