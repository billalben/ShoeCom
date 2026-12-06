import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";
import type { OrderStatus, ProductStatus } from "@/lib/generated/prisma/client";

type Variant = React.ComponentProps<typeof Badge>["variant"];

const ORDER_VARIANT: Record<OrderStatus, Variant> = {
  pending: "warning",
  paid: "info",
  fulfilled: "success",
  cancelled: "destructive",
};

const PRODUCT_VARIANT: Record<ProductStatus, Variant> = {
  draft: "warning",
  published: "success",
  archived: "muted",
};

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant={ORDER_VARIANT[status]}>{ORDER_STATUS_LABEL[status]}</Badge>
  );
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return (
    <Badge variant={PRODUCT_VARIANT[status]}>
      {PRODUCT_STATUS_LABEL[status]}
    </Badge>
  );
}
