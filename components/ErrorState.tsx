"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

/** Shared fallback for route-level `error.tsx` boundaries. */
export function ErrorState({
  error,
  retry,
  homeHref = "/",
  homeLabel = "Go home",
}: {
  error: unknown;
  retry: () => void;
  homeHref?: string;
  homeLabel?: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Server errors arrive with a generic message plus a digest that matches
  // the server log entry; show only the digest.
  const digest =
    error instanceof Error && "digest" in error
      ? String((error as Error & { digest?: string }).digest ?? "")
      : "";

  return (
    <div
      role="alert"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-4 py-16 text-center"
    >
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="max-w-md text-muted-foreground">
        An unexpected error occurred. Please try again; if it keeps happening,
        come back a little later.
      </p>
      {digest ? (
        <p className="text-xs text-muted-foreground">Reference: {digest}</p>
      ) : null}
      <div className="flex gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Link
          href={homeHref}
          className={buttonVariants({ variant: "outline" })}
        >
          {homeLabel}
        </Link>
      </div>
    </div>
  );
}

/** Shared body for `not-found.tsx` files. */
export function NotFoundState({
  title = "Page not found",
  message = "The page you're looking for doesn't exist or is no longer available.",
  href = "/",
  label = "Back to the shop",
}: {
  title?: string;
  message?: string;
  href?: string;
  label?: string;
}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 py-16 text-center">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="max-w-md text-muted-foreground">{message}</p>
      <Link href={href} className={buttonVariants()}>
        {label}
      </Link>
    </div>
  );
}
