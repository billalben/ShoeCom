"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { TAGS } from "@/lib/cache-tags";
import { parseWithZod } from "@conform-to/zod/v4";
import prisma from "@/lib/db";
import { requireUser } from "@/lib/session";
import { checkoutSchema } from "@/lib/schemas";
import { limitCheckout } from "@/lib/ratelimit";
import { acceptCurrentPrices, clearCart, getCart } from "@/lib/cart";
import { computeTotals } from "@/lib/pricing";
import {
  type ActionState,
  isUniqueViolation,
  rateLimitedReply,
} from "@/lib/action-helpers";

class OutOfStockError extends Error {
  constructor(readonly label: string) {
    super(`Not enough stock for ${label}`);
  }
}

const successUrl = (orderId: string) => `/checkout/success/${orderId}`;

/**
 * Place an order with the demo ("mock") payment:
 * 1. Revalidate the bag against the DB (availability, stock, prices).
 * 2. In one transaction, decrement stock with a conditional update per line
 *    (`stock >= quantity`, so concurrent checkouts can't oversell), then
 *    create the Order and its OrderItems. Any failure rolls everything back.
 * 3. Only after the commit, clear the bag.
 * The idempotency key (one per checkout page view) makes a double-submit
 * return the first order instead of charging twice.
 */
export async function placeOrder(_prev: ActionState, formData: FormData) {
  const user = await requireUser("/checkout");

  const submission = parseWithZod(formData, { schema: checkoutSchema });
  if (submission.status !== "success") return submission.reply();
  const { idempotencyKey, ...details } = submission.value;

  // Already placed (double click, back + resubmit): show that order.
  const existing = await prisma.order.findUnique({
    where: { idempotencyKey },
    select: { id: true, userId: true },
  });
  if (existing?.userId === user.id) redirect(successUrl(existing.id));

  if (!(await limitCheckout(user.id))) return rateLimitedReply(submission);

  const cart = await getCart(user.id);
  if (cart.lines.length === 0) {
    return submission.reply({ formErrors: ["Your bag is empty."] });
  }
  const short = cart.lines.find((line) => line.overStock);
  if (short) {
    return submission.reply({
      formErrors: [
        `${short.name} (size ${short.size}) only has ${short.stock} left. Update your bag and try again.`,
      ],
    });
  }
  if (cart.lines.some((line) => line.priceChanged)) {
    // Show the new total before charging it.
    await acceptCurrentPrices(user.id, cart.lines);
    return submission.reply({
      formErrors: [
        "Some prices changed since you added them. Check the updated total and place your order again.",
      ],
    });
  }

  const totals = computeTotals(cart.subtotal);

  let orderId: string;
  try {
    const order = await prisma.$transaction(async (tx) => {
      for (const line of cart.lines) {
        const updated = await tx.productVariant.updateMany({
          where: {
            id: line.variantId,
            stock: { gte: line.quantity },
            product: { status: "published", price: line.unitPrice },
          },
          data: { stock: { decrement: line.quantity } },
        });
        if (updated.count !== 1) {
          throw new OutOfStockError(`${line.name} (size ${line.size})`);
        }
      }

      return tx.order.create({
        data: {
          ...details,
          userId: user.id,
          idempotencyKey,
          // Demo payment: always approved.
          status: "paid",
          paymentReference: `mock_${randomUUID()}`,
          amount: totals.total,
          subtotal: totals.subtotal,
          shipping: totals.shipping,
          tax: totals.tax,
          items: {
            create: cart.lines.map((line) => ({
              productId: line.productId,
              variantId: line.variantId,
              productName: line.name,
              size: line.size,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              lineTotal: line.lineTotal,
            })),
          },
        },
        select: { id: true },
      });
    });
    orderId = order.id;
  } catch (error) {
    if (error instanceof OutOfStockError) {
      return submission.reply({
        formErrors: [
          `${error.label} just sold out or changed. Review your bag and try again.`,
        ],
      });
    }
    if (isUniqueViolation(error)) {
      // The same form was submitted twice at once and the other one won.
      const winner = await prisma.order.findUnique({
        where: { idempotencyKey },
        select: { id: true, userId: true },
      });
      if (winner?.userId === user.id) redirect(successUrl(winner.id));
    }
    throw error;
  }

  await clearCart(user.id);
  // Stock went down: refresh those product pages' size pickers.
  for (const productId of new Set(cart.lines.map((line) => line.productId))) {
    updateTag(TAGS.product(productId));
  }
  redirect(successUrl(orderId));
}
