import { Skeleton } from "@/components/ui/skeleton";

/** Checkout and the order confirmation need the session: shown meanwhile. */
export default function CheckoutLoading() {
  return (
    <div className="py-10" aria-busy="true" aria-label="Loading checkout">
      <Skeleton className="h-8 w-40" />
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4 rounded-md border p-6">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}
