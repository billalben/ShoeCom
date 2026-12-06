import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { SignInForm } from "@/components/auth/AuthForms";
import { FormMessage } from "@/components/auth/FormField";
import { safeNext } from "@/lib/auth-schemas";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);

  if (await getCurrentUser()) redirect(next);

  return (
    <AuthCard
      title="Sign in"
      description="Welcome back to ShoeCom."
      footer={
        <span>
          New here?{" "}
          <Link
            href="/sign-up"
            className="text-primary underline underline-offset-4"
          >
            Create an account
          </Link>
        </span>
      }
    >
      {params.reset ? (
        <div className="mb-4">
          <FormMessage tone="success">
            Password updated. Sign in with your new password.
          </FormMessage>
        </div>
      ) : null}
      <SignInForm next={next} />
    </AuthCard>
  );
}
