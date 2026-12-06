import { removeFromBag, updateBagQuantity } from "@/app/cart-actions";
import { buttonVariants } from "@/components/ui/button";
import { OrderSummary } from "@/components/storefront/OrderSummary";
import { requireUser } from "@/lib/session";
import { getCart, MAX_PER_LINE } from "@/lib/cart";
import { computeTotals } from "@/lib/pricing";
import { formatCurrency } from "@/lib/format";
import { MinusIcon, PlusIcon, ShoppingBag, Trash2Icon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const stepButton =
  "grid h-8 w-8 place-content-center rounded-md border text-sm hover:bg-muted disabled:pointer-events-none disabled:opacity-40";

export const metadata = { title: "Your bag" };

export default async function BagRoute() {
  const user = await requireUser("/bag");
  const cart = await getCart(user.id);
  const totals = computeTotals(cart.subtotal);
  const blocked = cart.lines.some((line) => line.overStock);

  if (cart.lines.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] flex-col items-center justify-center text-center">
        <div className="mx-auto grid h-20 w-20 place-content-center rounded-full bg-primary/10">
          <ShoppingBag className="h-10 w-10 text-primary" />
        </div>
        <h1 className="mt-6 text-xl font-semibold">Your bag is empty</h1>
        <p className="mx-auto mt-2 mb-8 max-w-sm text-sm leading-6 text-muted-foreground">
          {cart.removed > 0
            ? "Items in your bag are no longer available and were removed."
            : "Find a pair you like and add it to your bag."}
        </p>
        <Link href="/products/all" className={buttonVariants()}>
          Shop now
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-160px)] py-10">
      <h1 className="text-2xl font-bold">Your bag</h1>
      {cart.removed > 0 ? (
        <p role="status" className="mt-3 text-sm text-amber-700">
          Some items are no longer available and were removed from your bag.
        </p>
      ) : null}

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y rounded-md border">
          {cart.lines.map((line) => {
            const max = Math.min(line.stock, MAX_PER_LINE);
            return (
              <li key={line.variantId} className="flex gap-4 p-4">
                <Link
                  href={`/product/${line.slug}`}
                  className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28"
                  // Same target as the name link next to it: skip it for keyboard and
                  // screen-reader users.
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  <Image
                    className="rounded-md border object-cover"
                    fill
                    sizes="112px"
                    src={line.image}
                    alt=""
                  />
                </Link>
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex justify-between gap-4 font-medium">
                    <Link
                      href={`/product/${line.slug}`}
                      className="hover:underline"
                    >
                      {line.name}
                    </Link>
                    <span>{formatCurrency(line.lineTotal)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Size {line.size} · {formatCurrency(line.unitPrice)} each
                  </p>
                  {line.priceChanged ? (
                    <p className="text-sm text-amber-700">
                      Price changed from {formatCurrency(line.addedPrice)} to{" "}
                      {formatCurrency(line.unitPrice)}.
                    </p>
                  ) : null}
                  {line.overStock ? (
                    <p className="text-sm text-red-600">
                      {line.stock === 0
                        ? "Sold out. Remove it to check out."
                        : `Only ${line.stock} left. Lower the quantity to check out.`}
                    </p>
                  ) : null}

                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <form action={updateBagQuantity}>
                        <input
                          type="hidden"
                          name="variantId"
                          value={line.variantId}
                        />
                        <input
                          type="hidden"
                          name="quantity"
                          value={line.quantity - 1}
                        />
                        <button
                          type="submit"
                          className={stepButton}
                          aria-label={`Decrease quantity of ${line.name} size ${line.size}`}
                        >
                          <MinusIcon className="h-4 w-4" />
                        </button>
                      </form>
                      <span
                        className="w-6 text-center tabular-nums"
                        aria-live="polite"
                      >
                        <span className="sr-only">Quantity </span>
                        {line.quantity}
                      </span>
                      <form action={updateBagQuantity}>
                        <input
                          type="hidden"
                          name="variantId"
                          value={line.variantId}
                        />
                        <input
                          type="hidden"
                          name="quantity"
                          value={line.quantity + 1}
                        />
                        <button
                          type="submit"
                          className={stepButton}
                          disabled={line.quantity >= max}
                          aria-label={`Increase quantity of ${line.name} size ${line.size}`}
                        >
                          <PlusIcon className="h-4 w-4" />
                        </button>
                      </form>
                    </div>
                    <form action={removeFromBag}>
                      <input
                        type="hidden"
                        name="variantId"
                        value={line.variantId}
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-red-600"
                      >
                        <Trash2Icon className="h-4 w-4" aria-hidden="true" />{" "}
                        Remove
                        <span className="sr-only">
                          {" "}
                          {line.name} size {line.size}
                        </span>
                      </button>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="rounded-md border p-4">
          <h2 className="mb-4 font-semibold">Order summary</h2>
          <OrderSummary totals={totals} showFreeShippingHint />
          {blocked ? (
            <p className="mt-4 text-sm text-red-600">
              Fix the highlighted items to continue.
            </p>
          ) : (
            <Link
              href="/checkout"
              className={buttonVariants({
                size: "lg",
                className: "mt-6 w-full",
              })}
            >
              Checkout
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
