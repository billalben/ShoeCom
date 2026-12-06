import { Skeleton } from "@/components/ui/skeleton";

/** Auth pages check the session first (signed-in users are sent on). */
export default function AuthLoading() {
  return (
    <div
      className="mx-auto my-10 w-full max-w-sm space-y-4 rounded-xl border p-6"
      aria-busy="true"
      aria-label="Loading"
    >
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-4 w-56" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-9 w-full" />
    </div>
  );
}
