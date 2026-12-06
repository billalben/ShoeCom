"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import prisma from "@/lib/db";
import { requireUser } from "@/lib/session";
import { limitCart } from "@/lib/ratelimit";
import { parseId } from "@/lib/action-helpers";
import {
  addToCart,
  MAX_PER_LINE,
  removeFromCart,
  setCartQuantity,
} from "@/lib/cart";

export type AddToBagState =
  { status: "idle" } | { status: "added" | "error"; message: string };

const RATE_LIMITED = "You're doing that too quickly. Try again in a moment.";

/** A published product's size, or null. */
function findVariant(variantId: string) {
  return prisma.productVariant.findFirst({
    where: { id: variantId, product: { status: "published" } },
    select: {
      id: true,
      size: true,
      stock: true,
      product: { select: { price: true, slug: true } },
    },
  });
}

const quantitySchema = z.coerce.number().int().min(0).max(MAX_PER_LINE);

/**
 * The bag and navbar badge aren't cached (they're per user and stream in on
 * each request), so re-rendering the current page is enough.
 */
function revalidateBag() {
  refresh();
}

export async function addToBag(
  _prev: AddToBagState,
  formData: FormData,
): Promise<AddToBagState> {
  const slug = String(formData.get("slug") ?? "");
  const user = await requireUser(slug ? `/product/${slug}` : "/bag");

  const variantId = formData.get("variantId");
  if (typeof variantId !== "string" || variantId === "") {
    return { status: "error", message: "Choose a size first." };
  }
  if (!(await limitCart(user.id))) {
    return { status: "error", message: RATE_LIMITED };
  }

  const variant = await findVariant(variantId);
  if (!variant) {
    return { status: "error", message: "That size is no longer available." };
  }
  if (variant.stock <= 0) {
    return { status: "error", message: `Size ${variant.size} is sold out.` };
  }

  const quantity = quantitySchema.safeParse(formData.get("quantity") ?? 1);
  const amount = quantity.success && quantity.data > 0 ? quantity.data : 1;

  const { previous, now } = await addToCart(
    user.id,
    variant,
    variant.product.price,
    amount,
  );
  revalidateBag();

  if (now === previous) {
    const limit = Math.min(variant.stock, MAX_PER_LINE);
    return {
      status: "error",
      message: `You already have ${limit} of size ${variant.size} in your bag, the most available.`,
    };
  }
  const added = now - previous;
  const capped =
    added < amount ? ` Only ${added} could be added: that's all we have.` : "";
  return {
    status: "added",
    message: `Added ${added} × size ${variant.size} to your bag.${capped}`,
  };
}

export async function updateBagQuantity(formData: FormData) {
  const user = await requireUser("/bag");
  if (!(await limitCart(user.id))) return;

  const variantId = parseId(formData.get("variantId"));
  const quantity = quantitySchema.safeParse(formData.get("quantity"));
  if (!quantity.success) return;

  const variant = await findVariant(variantId);
  if (!variant || quantity.data === 0) {
    await removeFromCart(user.id, variantId);
  } else {
    await setCartQuantity(
      user.id,
      variant,
      variant.product.price,
      quantity.data,
    );
  }
  revalidateBag();
}

export async function removeFromBag(formData: FormData) {
  const user = await requireUser("/bag");
  if (!(await limitCart(user.id))) return;

  await removeFromCart(user.id, parseId(formData.get("variantId")));
  revalidateBag();
}
