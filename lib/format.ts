/** Money is stored as integer cents (USD) everywhere in the database. */
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** 12999 -> "$129.99" */
export function formatCurrency(cents: number) {
  return usd.format(cents / 100);
}

const shortDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

/** Date shown in admin tables: "Dec 6, 2026". */
export function formatDate(date: Date) {
  return shortDate.format(date);
}

/** Cents -> the dollar string shown in admin price inputs (12999 -> "129.99"). */
export function centsToDollarInput(cents: number) {
  return (cents / 100).toFixed(2);
}

/** Sort shoe sizes naturally: "7", "7.5", "8", "10" (not "10", "7", ...). */
export function bySize(a: { size: string }, b: { size: string }) {
  return a.size.localeCompare(b.size, undefined, { numeric: true });
}
