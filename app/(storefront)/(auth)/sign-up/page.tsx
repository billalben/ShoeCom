import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { SignUpForm } from "@/components/auth/AuthForms";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <AuthCard
      title="Create account"
      description="Sign up to start shopping."
      footer={
        <span>
          Already have an account?{" "}
          <Link
            href="/sign-in"
            className="text-primary underline underline-offset-4"
          >
            Sign in
          </Link>
        </span>
      }
    >
      <SignUpForm />
    </AuthCard>
  );
}
