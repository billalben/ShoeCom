-- Phase 3 checkout: order number, idempotency key, contact details and the
-- subtotal/shipping/tax breakdown. SERIAL numbers existing orders.

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "contactEmail" TEXT,
ADD COLUMN     "contactPhone" TEXT,
ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "orderNumber" SERIAL NOT NULL,
ADD COLUMN     "shipping" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "subtotal" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "tax" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "Order"("idempotencyKey");


-- Legacy orders only stored a total; treat it as the subtotal.
UPDATE "Order" SET "subtotal" = "amount";
