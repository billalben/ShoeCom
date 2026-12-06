"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import {
  fieldErrors,
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  type FieldErrors,
} from "@/lib/auth-schemas";
import { FormField, FormMessage } from "./FormField";

type AuthError = { status?: number; code?: string; message?: string } | null;

function describeError(error: AuthError, fallback: string) {
  if (!error) return fallback;
  if (error.status === 429)
    return "Too many attempts. Wait a minute and try again.";
  return error.message || fallback;
}

function SubmitButton({ pending, text }: { pending: boolean; text: string }) {
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
      {pending ? "Please wait" : text}
    </Button>
  );
}

function formValues(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

export function SignInForm({ next }: { next: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<{
    tone: "error" | "success";
    text: string;
  } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = signInSchema.safeParse(formValues(event));
    setMessage(null);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setPending(true);

    const { error } = await authClient.signIn.email({
      ...parsed.data,
      callbackURL: next,
    });

    if (error) {
      setPending(false);
      if (error.code === "EMAIL_NOT_VERIFIED") {
        return setMessage({
          tone: "error",
          text: "Please verify your email first. We've sent you a new verification link.",
        });
      }
      return setMessage({
        tone: "error",
        text: describeError(error, "Invalid email or password."),
      });
    }

    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {message ? (
        <FormMessage tone={message.tone}>{message.text}</FormMessage>
      ) : null}
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email}
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password}
      />
      <Link
        href="/forgot-password"
        className="self-end text-sm text-primary hover:underline"
      >
        Forgot password?
      </Link>
      <SubmitButton pending={pending} text="Sign in" />
    </form>
  );
}

export function SignUpForm() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = signUpSchema.safeParse(formValues(event));
    setMessage(null);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setPending(true);

    const { name, email, password } = parsed.data;
    const { error } = await authClient.signUp.email({
      name,
      email,
      password,
      callbackURL: "/verify-email",
    });
    setPending(false);

    if (error)
      return setMessage(describeError(error, "Could not create your account."));
    setDone(true);
  }

  if (done) {
    return (
      <FormMessage tone="success">
        Check your inbox: we&apos;ve sent you a link to verify your email and
        finish signing up.
      </FormMessage>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {message ? <FormMessage tone="error">{message}</FormMessage> : null}
      <FormField
        name="name"
        label="Name"
        autoComplete="name"
        error={errors.name}
      />
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email}
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        error={errors.password}
      />
      <FormField
        name="confirmPassword"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword}
      />
      <SubmitButton pending={pending} text="Create account" />
    </form>
  );
}

export function ForgotPasswordForm() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<{
    tone: "error" | "success";
    text: string;
  } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = forgotPasswordSchema.safeParse(formValues(event));
    setMessage(null);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setPending(true);

    const { error } = await authClient.requestPasswordReset({
      email: parsed.data.email,
      redirectTo: "/reset-password",
    });
    setPending(false);

    if (error?.status === 429) {
      return setMessage({ tone: "error", text: describeError(error, "") });
    }
    // Same answer whether or not the account exists.
    setMessage({
      tone: "success",
      text: "If an account exists for that email, we've sent a reset link.",
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {message ? (
        <FormMessage tone={message.tone}>{message.text}</FormMessage>
      ) : null}
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email}
      />
      <SubmitButton pending={pending} text="Send reset link" />
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = resetPasswordSchema.safeParse(formValues(event));
    setMessage(null);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setPending(true);

    const { error } = await authClient.resetPassword({
      newPassword: parsed.data.password,
      token,
    });

    if (error) {
      setPending(false);
      return setMessage(
        describeError(error, "This reset link is invalid or has expired."),
      );
    }
    router.push("/sign-in?reset=1");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {message ? <FormMessage tone="error">{message}</FormMessage> : null}
      <FormField
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        error={errors.password}
      />
      <FormField
        name="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword}
      />
      <SubmitButton pending={pending} text="Set new password" />
    </form>
  );
}

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await authClient.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      Log out
    </button>
  );
}
