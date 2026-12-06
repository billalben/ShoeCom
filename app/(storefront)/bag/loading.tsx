import { Skeleton } from "@/components/ui/skeleton";

export default function BagLoading() {
  return (
    <div className="py-10" aria-busy="true" aria-label="Loading your bag">
      <Skeleton className="h-8 w-40" />
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <div className="divide-y rounded-md border">
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="flex gap-4 p-4">
              <Skeleton className="h-24 w-24 sm:h-28 sm:w-28" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-8 w-28" />
              </div>
            </div>
          ))}
        </div>
        <Skeleton className="h-56 w-full" />
      </div>
    </div>
  );
}
