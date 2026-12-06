/** Money is stored as integer cents (USD) everywhere in the database. */
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** 12999 -> "$129.99" */
export function formatCurrency(cents: number) {
  return usd.format(cents / 100);
}

/** Cents -> the dollar string shown in admin price inputs (12999 -> "129.99"). */
export function centsToDollarInput(cents: number) {
  return (cents / 100).toFixed(2);
}
