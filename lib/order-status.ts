import type { OrderStatus } from "@/lib/generated/prisma/client";

/** Allowed admin moves. Fulfilled and cancelled orders are final. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["fulfilled", "cancelled"],
  fulfilled: [],
  cancelled: [],
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  fulfilled: "Fulfilled",
  cancelled: "Cancelled",
};

/** Button text for moving to a status. */
export const ORDER_ACTION_LABEL: Record<OrderStatus, string> = {
  pending: "Mark pending",
  paid: "Mark as paid",
  fulfilled: "Mark as fulfilled",
  cancelled: "Cancel order",
};
