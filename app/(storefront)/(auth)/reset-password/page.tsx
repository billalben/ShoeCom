import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/AuthForms";
import { FormMessage } from "@/components/auth/FormField";

export const metadata: Metadata = { title: "Reset password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;

  return (
    <AuthCard
      title="Reset password"
      footer={
        <Link
          href="/forgot-password"
          className="text-primary underline underline-offset-4"
        >
          Request a new link
        </Link>
      }
    >
      {token && !error ? (
        <ResetPasswordForm token={token} />
      ) : (
        <FormMessage tone="error">
          This reset link is invalid or has expired.
        </FormMessage>
      )}
    </AuthCard>
  );
}
