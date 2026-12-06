import { formatCurrency } from "@/lib/format";
import { FREE_SHIPPING_FROM, type Totals } from "@/lib/pricing";

/** Subtotal / shipping / tax / total, shared by bag, checkout and receipts. */
export function OrderSummary({
  totals,
  showFreeShippingHint = false,
}: {
  totals: Totals;
  showFreeShippingHint?: boolean;
}) {
  const toFree = FREE_SHIPPING_FROM - totals.subtotal;

  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd>{formatCurrency(totals.subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Shipping</dt>
        <dd>
          {totals.shipping === 0 ? "Free" : formatCurrency(totals.shipping)}
        </dd>
      </div>
      {showFreeShippingHint && totals.shipping > 0 && toFree > 0 ? (
        <p className="text-xs text-muted-foreground">
          Add {formatCurrency(toFree)} more for free shipping.
        </p>
      ) : null}
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Tax</dt>
        <dd>{formatCurrency(totals.tax)}</dd>
      </div>
      <div className="flex justify-between border-t pt-2 text-base font-semibold">
        <dt>Total</dt>
        <dd>{formatCurrency(totals.total)}</dd>
      </div>
    </dl>
  );
}
