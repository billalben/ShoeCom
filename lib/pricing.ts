/**
 * Order totals, in integer cents. The bag, checkout page and order creation
 * all use this helper so the customer sees exactly what they're charged.
 */
export const SHIPPING_FLAT = 999;
export const FREE_SHIPPING_FROM = 15000;
/** Demo store: no sales tax. Set e.g. 0.08 for 8%. */
export const TAX_RATE = 0;

export function computeTotals(subtotal: number) {
  const shipping =
    subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FLAT;
  const tax = Math.round(subtotal * TAX_RATE);
  return { subtotal, shipping, tax, total: subtotal + shipping + tax };
}

export type Totals = ReturnType<typeof computeTotals>;

/** Order 42 -> "SC-000042". */
export function formatOrderNumber(orderNumber: number) {
  return `SC-${String(orderNumber).padStart(6, "0")}`;
}
