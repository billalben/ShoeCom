import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Previous / page n of N / next, keeping the other search params. */
export function Pagination({
  page,
  pages,
  href,
  className = "mt-10",
}: {
  page: number;
  pages: number;
  href: (page: number) => string;
  className?: string;
}) {
  if (pages <= 1) return null;

  const link = (target: number, label: string, icon: React.ReactNode) =>
    target < 1 || target > pages ? (
      <span
        aria-disabled="true"
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "pointer-events-none opacity-50",
        )}
      >
        {icon}
        <span className="sr-only sm:not-sr-only">{label}</span>
      </span>
    ) : (
      <Link
        href={href(target)}
        className={buttonVariants({ variant: "outline", size: "sm" })}
        aria-label={`${label} page`}
      >
        {icon}
        <span className="sr-only sm:not-sr-only">{label}</span>
      </Link>
    );

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center justify-center gap-4", className)}
    >
      {link(page - 1, "Previous", <ChevronLeft className="h-4 w-4" />)}
      <span className="text-sm text-muted-foreground" aria-current="page">
        Page {page} of {pages}
      </span>
      {link(page + 1, "Next", <ChevronRight className="h-4 w-4" />)}
    </nav>
  );
}
