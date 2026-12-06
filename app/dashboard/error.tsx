"use client";

import { ErrorState } from "@/components/ErrorState";

export default function DashboardError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      homeHref="/dashboard"
      homeLabel="Back to dashboard"
    />
  );
}
