"use client";

import { startTransition, useActionState } from "react";
import { Loader2 } from "lucide-react";
import { useForm } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod/v4";
import { placeOrder } from "@/app/checkout-actions";
import { checkoutSchema, SHIPPING_COUNTRIES } from "@/lib/schemas";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";

type FieldName = keyof typeof checkoutSchema.shape;

export function CheckoutForm({
  idempotencyKey,
  total,
  defaults,
}: {
  idempotencyKey: string;
  total: number;
  defaults: { contactEmail: string; shippingName: string };
}) {
  const [lastResult, action, pending] = useActionState(placeOrder, undefined);
  const [form, fields] = useForm({
    lastResult,
    defaultValue: { ...defaults, shippingCountry: "US" },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: checkoutSchema });
    },
    shouldValidate: "onBlur",
    shouldRevalidate: "onInput",
  });

  /** Label + input + error, wired up with ids for accessibility. */
  const field = (
    name: FieldName,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => {
    const meta = fields[name];
    const errorId = `${meta.id}-error`;
    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor={meta.id}>{label}</Label>
        <Input
          id={meta.id}
          name={meta.name}
          key={meta.key}
          defaultValue={meta.initialValue as string | undefined}
          aria-invalid={meta.errors ? true : undefined}
          aria-describedby={meta.errors ? errorId : undefined}
          {...props}
        />
        {meta.errors ? (
          <p id={errorId} className="text-sm text-red-600">
            {meta.errors.join(" ")}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <form
      id={form.id}
      noValidate
      // Dispatched manually instead of `action={...}`: React resets a form
      // after its action runs, which would wipe the address whenever the
      // server sends back an error (e.g. a price change).
      onSubmit={(event) => {
        form.onSubmit(event);
        if (event.defaultPrevented) return; // client validation failed
        event.preventDefault();
        if (pending) return;
        const formData = new FormData(event.currentTarget);
        startTransition(() => action(formData));
      }}
      className="flex flex-col gap-8"
    >
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Contact</h2>
        {field("contactEmail", "Email", {
          type: "email",
          autoComplete: "email",
        })}
        {field("contactPhone", "Phone (optional)", {
          type: "tel",
          autoComplete: "tel",
        })}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Shipping address</h2>
        {field("shippingName", "Full name", { autoComplete: "name" })}
        {field("shippingLine1", "Address", {
          autoComplete: "address-line1",
        })}
        {field("shippingLine2", "Apartment, suite, etc. (optional)", {
          autoComplete: "address-line2",
        })}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("shippingCity", "City", { autoComplete: "address-level2" })}
          {field("shippingState", "State / region (optional)", {
            autoComplete: "address-level1",
          })}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("shippingPostalCode", "Postal code", {
            autoComplete: "postal-code",
          })}
          <div className="flex flex-col gap-2">
            <Label htmlFor={fields.shippingCountry.id}>Country</Label>
            <select
              id={fields.shippingCountry.id}
              name={fields.shippingCountry.name}
              key={fields.shippingCountry.key}
              defaultValue={fields.shippingCountry.initialValue as string}
              autoComplete="country"
              className="h-9 rounded-md border bg-transparent px-3 text-sm"
            >
              {SHIPPING_COUNTRIES.map((country) => (
                <option key={country.value} value={country.value}>
                  {country.label}
                </option>
              ))}
            </select>
            {fields.shippingCountry.errors ? (
              <p className="text-sm text-red-600">
                {fields.shippingCountry.errors.join(" ")}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Payment</h2>
        <div className="rounded-md border border-dashed bg-muted/40 p-4 text-sm">
          <p className="font-medium">Demo payment</p>
          <p className="mt-1 text-muted-foreground">
            This is a practice store. No card is needed and nothing is charged;
            placing the order marks it as paid.
          </p>
        </div>
      </section>

      {form.errors ? (
        <p role="alert" className="text-sm text-red-600">
          {form.errors.join(" ")}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Placing order…
          </>
        ) : (
          `Place order · ${formatCurrency(total)}`
        )}
      </Button>
    </form>
  );
}
