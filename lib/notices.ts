/**
 * Messages a dashboard action can hand to the next page as `?notice=<code>`
 * (see `ActionNotice`). Only these codes are shown, so the URL can't be used
 * to put arbitrary text in a toast.
 */
export const NOTICES = {
  "product-created": { kind: "success", message: "Product created." },
  "product-updated": { kind: "success", message: "Product saved." },
  "product-deleted": { kind: "success", message: "Product deleted." },
  "banner-created": { kind: "success", message: "Banner created." },
  "banner-deleted": { kind: "success", message: "Banner deleted." },
  "banner-shown": {
    kind: "success",
    message: "Banner is now on the homepage.",
  },
  "banner-hidden": {
    kind: "success",
    message: "Banner hidden from the homepage.",
  },
  "order-updated": { kind: "success", message: "Order status updated." },
  "order-stale": {
    kind: "error",
    message:
      "This order was changed by someone else. Check its status and try again.",
  },
} as const satisfies Record<
  string,
  { kind: "success" | "error"; message: string }
>;

export type Notice = keyof typeof NOTICES;

export const withNotice = (path: string, notice: Notice) =>
  `${path}${path.includes("?") ? "&" : "?"}notice=${notice}`;
