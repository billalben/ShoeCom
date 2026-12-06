"use client";

import { startTransition, useActionState, useState } from "react";
import { Loader2, ShoppingBag } from "lucide-react";
import { addToBag, type AddToBagState } from "@/app/cart-actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LOW_STOCK = 3;

function AddButton({
  disabled,
  pending,
}: {
  disabled: boolean;
  pending: boolean;
}) {
  return (
    <Button
      size="lg"
      className="mt-5 w-full"
      type="submit"
      disabled={disabled || pending}
    >
      {pending ? (
        <Loader2 className="mr-4 h-5 w-5 animate-spin" />
      ) : (
        <ShoppingBag className="mr-4 h-5 w-5" />
      )}
      {pending ? "Adding…" : "Add to Bag"}
    </Button>
  );
}

export function AddToBagForm({
  slug,
  variants,
}: {
  slug: string;
  variants: { id: string; size: string; stock: number }[];
}) {
  const [state, action, pending] = useActionState<AddToBagState, FormData>(
    addToBag,
    { status: "idle" },
  );
  const [selected, setSelected] = useState<string | null>(null);
  const selectedVariant = variants.find((variant) => variant.id === selected);
  const soldOut = variants.every((variant) => variant.stock <= 0);

  return (
    // Submitted manually rather than via `action={...}` so React doesn't reset
    // the form (and the chosen size) after every add.
    <form
      className="mt-6"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => action(formData));
      }}
    >
      <input type="hidden" name="slug" value={slug} />
      <fieldset>
        <legend className="text-sm font-medium text-gray-900">Size (US)</legend>
        {variants.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Sizes are coming soon.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
            {variants.map((variant) => {
              const out = variant.stock <= 0;
              return (
                <label
                  key={variant.id}
                  className={cn(
                    "flex h-11 cursor-pointer items-center justify-center rounded-md border text-sm font-medium focus-within:ring-2 focus-within:ring-primary",
                    selected === variant.id &&
                      "border-primary bg-primary text-primary-foreground",
                    out &&
                      "cursor-not-allowed bg-muted text-muted-foreground line-through",
                  )}
                >
                  <input
                    type="radio"
                    name="variantId"
                    value={variant.id}
                    disabled={out}
                    required
                    className="sr-only"
                    checked={selected === variant.id}
                    onChange={() => setSelected(variant.id)}
                  />
                  {variant.size}
                  {out ? <span className="sr-only"> (sold out)</span> : null}
                </label>
              );
            })}
          </div>
        )}
      </fieldset>

      <p className="mt-2 min-h-5 text-sm text-amber-700">
        {selectedVariant && selectedVariant.stock <= LOW_STOCK
          ? `Only ${selectedVariant.stock} left in size ${selectedVariant.size}.`
          : null}
      </p>

      <AddButton
        disabled={soldOut || variants.length === 0}
        pending={pending}
      />

      <p
        role="status"
        className={cn(
          "mt-3 min-h-5 text-sm",
          state.status === "error" ? "text-red-600" : "text-green-700",
        )}
      >
        {state.status === "idle" ? null : state.message}
      </p>
    </form>
  );
}
