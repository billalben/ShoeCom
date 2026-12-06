"use server";

import { notFound, redirect } from "next/navigation";
import { parseWithZod } from "@conform-to/zod/v4";
import { bannerSchema, productSchema } from "@/lib/schemas";
import prisma from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { limitAdmin } from "@/lib/ratelimit";
import {
  type ActionState,
  isUniqueViolation,
  orNotFound,
  parseId,
  rateLimitedReply,
  requireAdminWrite,
} from "@/lib/action-helpers";
import { uniqueProductSlug } from "@/lib/slug";
import { z } from "zod";
import { ORDER_TRANSITIONS } from "@/lib/order-status";

const orderStatusSchema = z.enum(["pending", "paid", "fulfilled", "cancelled"]);

function revalidateStorefront() {
  // Product and banner changes are visible on every storefront route.
  revalidatePath("/", "layout");
}

export async function createProduct(
  _prevState: ActionState,
  formData: FormData,
) {
  const user = await requireAdmin();

  const submission = parseWithZod(formData, {
    schema: productSchema,
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

  if (!(await limitAdmin(user.id))) return rateLimitedReply(submission);

  const { variants, ...product } = submission.value;

  try {
    await prisma.product.create({
      data: {
        ...product,
        slug: await uniqueProductSlug(product.name),
        variants: { create: variants },
      },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return submission.reply({
      fieldErrors: { sku: ["Another product already uses this SKU"] },
    });
  }

  revalidatePath("/dashboard/products");
  revalidateStorefront();

  redirect("/dashboard/products");
}

export async function editProduct(_prevState: ActionState, formData: FormData) {
  const user = await requireAdmin();

  const submission = parseWithZod(formData, {
    schema: productSchema,
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

  if (!(await limitAdmin(user.id))) return rateLimitedReply(submission);

  const productId = parseId(formData.get("productId"));

  const { variants, ...product } = submission.value;
  const sizes = variants.map((variant) => variant.size);

  try {
    // Slug stays as created so existing links keep working. Sizes are synced:
    // removed sizes are deleted (order lines keep their snapshot), the rest
    // are upserted so their ids, and references to them, are kept.
    await orNotFound(
      prisma.$transaction([
        prisma.product.update({
          where: { id: productId },
          data: {
            ...product,
            // Clearing the inputs must clear the columns.
            sku: product.sku ?? null,
            compareAtPrice: product.compareAtPrice ?? null,
          },
        }),
        prisma.productVariant.deleteMany({
          where: { productId, size: { notIn: sizes } },
        }),
        ...variants.map((variant) =>
          prisma.productVariant.upsert({
            where: { productId_size: { productId, size: variant.size } },
            create: { productId, ...variant },
            update: { stock: variant.stock },
          }),
        ),
      ]),
    );
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return submission.reply({
      fieldErrors: { sku: ["Another product already uses this SKU"] },
    });
  }

  revalidatePath("/dashboard/products");
  revalidateStorefront();

  redirect("/dashboard/products");
}

export async function deleteProduct(formData: FormData) {
  await requireAdminWrite();

  const productId = parseId(formData.get("productId"));

  await orNotFound(prisma.product.delete({ where: { id: productId } }));

  revalidatePath("/dashboard/products");
  revalidateStorefront();

  redirect("/dashboard/products");
}

export async function createBanner(
  _prevState: ActionState,
  formData: FormData,
) {
  const user = await requireAdmin();

  const submission = parseWithZod(formData, {
    schema: bannerSchema,
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

  if (!(await limitAdmin(user.id))) return rateLimitedReply(submission);

  await prisma.banner.create({
    data: submission.value,
  });

  revalidatePath("/dashboard/banner");
  revalidateStorefront();

  redirect("/dashboard/banner");
}

export async function deleteBanner(formData: FormData) {
  await requireAdminWrite();

  const bannerId = parseId(formData.get("bannerId"));

  await orNotFound(prisma.banner.delete({ where: { id: bannerId } }));

  revalidatePath("/dashboard/banner");
  revalidateStorefront();

  redirect("/dashboard/banner");
}

export async function toggleBannerActive(formData: FormData) {
  await requireAdminWrite();

  const bannerId = parseId(formData.get("bannerId"));
  const banner = await prisma.banner.findUnique({
    where: { id: bannerId },
    select: { isActive: true },
  });
  if (!banner) notFound();

  await prisma.banner.update({
    where: { id: bannerId },
    data: { isActive: !banner.isActive },
  });

  revalidatePath("/dashboard/banner");
  revalidateStorefront();
}

/**
 * Move an order to another status. The update is conditional on the status
 * the admin saw, so two admins can't both apply a transition. Cancelling puts
 * every line's quantity back into stock in the same transaction.
 */
export async function updateOrderStatus(formData: FormData) {
  await requireAdminWrite();

  const orderId = parseId(formData.get("orderId"));
  const from = orderStatusSchema.safeParse(formData.get("from"));
  const to = orderStatusSchema.safeParse(formData.get("to"));
  if (!from.success || !to.success) notFound();
  if (!ORDER_TRANSITIONS[from.data].includes(to.data)) {
    throw new Error(`Can't move an order from ${from.data} to ${to.data}`);
  }

  await prisma.$transaction(async (tx) => {
    const moved = await tx.order.updateMany({
      where: { id: orderId, status: from.data },
      data: { status: to.data },
    });
    // Already changed by someone else (or gone): leave it as it is.
    if (moved.count !== 1) return;

    if (to.data === "cancelled") {
      const items = await tx.orderItem.findMany({
        where: { orderId, variantId: { not: null } },
        select: { variantId: true, quantity: true },
      });
      for (const item of items) {
        await tx.productVariant.updateMany({
          where: { id: item.variantId! },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
  });

  revalidatePath("/dashboard", "layout");
  revalidateStorefront();
}
