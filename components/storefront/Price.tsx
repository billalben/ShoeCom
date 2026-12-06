import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";

/** Price with the compare-at price struck through when it's a real markdown. */
export function Price({
  price,
  compareAtPrice,
  className,
}: {
  price: number;
  compareAtPrice?: number | null;
  className?: string;
}) {
  const onSale = compareAtPrice != null && compareAtPrice > price;

  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span>{formatCurrency(price)}</span>
      {onSale ? (
        <s className="text-[0.8em] font-normal text-muted-foreground">
          <span className="sr-only">Was </span>
          {formatCurrency(compareAtPrice)}
        </s>
      ) : null}
    </span>
  );
}
