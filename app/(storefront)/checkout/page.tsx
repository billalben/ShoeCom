import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getCart } from "@/lib/cart";
import { computeTotals } from "@/lib/pricing";
import { formatCurrency } from "@/lib/format";
import { CheckoutForm } from "@/components/storefront/CheckoutForm";
import { OrderLines } from "@/components/storefront/OrderLines";
import { OrderSummary } from "@/components/storefront/OrderSummary";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const cart = await getCart(user.id);

  // Nothing to buy, or the bag needs fixing first.
  if (cart.lines.length === 0 || cart.lines.some((line) => line.overStock)) {
    redirect("/bag");
  }

  const totals = computeTotals(cart.subtotal);
  const changed = cart.lines.filter((line) => line.priceChanged);

  return (
    <div className="py-10">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">Checkout</h1>
        <Link href="/bag" className="text-sm text-primary hover:underline">
          Back to bag
        </Link>
      </div>

      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[1fr_380px]">
        <CheckoutForm
          idempotencyKey={randomUUID()}
          total={totals.total}
          defaults={{ contactEmail: user.email, shippingName: user.name }}
        />

        <aside className="rounded-md border p-4 lg:sticky lg:top-6">
          <h2 className="font-semibold">Order review</h2>
          {changed.length > 0 ? (
            <ul className="mt-3 space-y-1 text-sm text-amber-700">
              {changed.map((line) => (
                <li key={line.variantId}>
                  {line.name} is now {formatCurrency(line.unitPrice)} (was{" "}
                  {formatCurrency(line.addedPrice)}).
                </li>
              ))}
            </ul>
          ) : null}
          <OrderLines
            lines={cart.lines.map((line) => ({ ...line, key: line.variantId }))}
          />
          <div className="mt-2 border-t pt-4">
            <OrderSummary totals={totals} />
          </div>
        </aside>
      </div>
    </div>
  );
}
