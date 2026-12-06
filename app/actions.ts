"use server";

import { notFound, redirect } from "next/navigation";
import { parseWithZod } from "@conform-to/zod/v4";
import { bannerSchema, productSchema } from "@/lib/schemas";
import prisma from "@/lib/db";
import { updateTag } from "next/cache";
import { TAGS } from "@/lib/cache-tags";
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
import { after } from "next/server";
import { withNotice } from "@/lib/notices";
import { deleteUnusedImages } from "@/lib/uploadthing-server";

const orderStatusSchema = z.enum(["pending", "paid", "fulfilled", "cancelled"]);

/**
 * Expire the storefront's cached data for what changed. The dashboard isn't
 * cached (it renders per request), so it needs nothing here.
 */
function expireProducts() {
  updateTag(TAGS.products);
}

function expireBanners() {
  updateTag(TAGS.banners);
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

  expireProducts();

  redirect(withNotice("/dashboard/products", "product-created"));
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
  const before = await prisma.product.findUnique({
    where: { id: productId },
    select: { images: true },
  });
  if (!before) notFound();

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

  const removed = before.images.filter(
    (image) => !product.images.includes(image),
  );
  after(() => deleteUnusedImages(removed));

  expireProducts();

  redirect(withNotice("/dashboard/products", "product-updated"));
}

export async function deleteProduct(formData: FormData) {
  await requireAdminWrite();

  const productId = parseId(formData.get("productId"));

  const deleted = await orNotFound(
    prisma.product.delete({
      where: { id: productId },
      select: { images: true },
    }),
  );
  after(() => deleteUnusedImages(deleted.images));

  expireProducts();

  redirect(withNotice("/dashboard/products", "product-deleted"));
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

  expireBanners();

  redirect(withNotice("/dashboard/banner", "banner-created"));
}

export async function deleteBanner(formData: FormData) {
  await requireAdminWrite();

  const bannerId = parseId(formData.get("bannerId"));

  const deleted = await orNotFound(
    prisma.banner.delete({
      where: { id: bannerId },
      select: { imageString: true },
    }),
  );
  after(() => deleteUnusedImages([deleted.imageString]));

  expireBanners();

  redirect(withNotice("/dashboard/banner", "banner-deleted"));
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

  expireBanners();
  redirect(
    withNotice(
      "/dashboard/banner",
      banner.isActive ? "banner-hidden" : "banner-shown",
    ),
  );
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

  const restocked: string[] = [];
  const applied = await prisma.$transaction(async (tx) => {
    const moved = await tx.order.updateMany({
      where: { id: orderId, status: from.data },
      data: { status: to.data },
    });
    // Already changed by someone else (or gone): leave it as it is.
    if (moved.count !== 1) return false;

    if (to.data === "cancelled") {
      const items = await tx.orderItem.findMany({
        where: { orderId, variantId: { not: null } },
        select: { variantId: true, productId: true, quantity: true },
      });
      for (const item of items) {
        if (item.productId) restocked.push(item.productId);
        await tx.productVariant.updateMany({
          where: { id: item.variantId! },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
    return true;
  });

  // Cancelling put stock back: refresh those product pages' size pickers.
  for (const productId of new Set(restocked)) {
    updateTag(TAGS.product(productId));
  }
  redirect(
    withNotice(
      `/dashboard/orders/${orderId}`,
      applied ? "order-updated" : "order-stale",
    ),
  );
}
