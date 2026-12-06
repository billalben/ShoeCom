"use server";

import { notFound, redirect } from "next/navigation";
import { parseWithZod } from "@conform-to/zod/v4";
import type { SubmissionResult } from "@conform-to/react";
import { z } from "zod";
import { bannerSchema, productSchema } from "@/lib/schemas";
import prisma from "@/lib/db";
import { revalidatePath } from "next/cache";
import { Cart } from "@/lib/types";
import { redis } from "@/lib/redis";
import { requireAdmin, requireUser } from "@/lib/session";
import { Prisma } from "@/lib/generated/prisma/client";
import { limitAdmin, limitCart, RateLimitError } from "@/lib/ratelimit";

type ActionState = SubmissionResult | undefined;

const idSchema = z.string().trim().min(1).max(100);

/** A missing or malformed id means the record doesn't exist: show the 404. */
function parseId(value: unknown): string {
  const result = idSchema.safeParse(value);
  if (!result.success) notFound();
  return result.data;
}

/** Prisma throws P2025 when update/delete targets a row that's already gone. */
async function orNotFound<T>(query: Promise<T>): Promise<T> {
  try {
    return await query;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      notFound();
    }
    throw error;
  }
}

/** Admin gate + write rate limit, shared by every dashboard mutation. */
async function requireAdminWrite() {
  const user = await requireAdmin();
  if (!(await limitAdmin(user.id))) throw new RateLimitError();
  return user;
}

const rateLimitedReply = (submission: {
  reply: (o: { formErrors: string[] }) => SubmissionResult;
}) => submission.reply({ formErrors: [new RateLimitError().message] });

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

  await prisma.product.create({
    data: {
      name: submission.value.name,
      description: submission.value.description,
      status: submission.value.status,
      price: submission.value.price,
      images: submission.value.images,
      category: submission.value.category,
      isFeatured: submission.value.isFeatured,
    },
  });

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

  await orNotFound(
    prisma.product.update({
      where: {
        id: productId,
      },
      data: {
        name: submission.value.name,
        description: submission.value.description,
        category: submission.value.category,
        price: submission.value.price,
        isFeatured: submission.value.isFeatured,
        status: submission.value.status,
        images: submission.value.images,
      },
    }),
  );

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
    data: {
      title: submission.value.title,
      imageString: submission.value.imageString,
    },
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

export async function addItem(productId: string) {
  const id = parseId(productId);
  const user = await requireUser(`/product/${id}`);
  if (!(await limitCart(user.id))) throw new RateLimitError();

  let cart: Cart | null = await redis.get(`cart-${user.id}`);

  const selectedProduct = await prisma.product.findFirst({
    select: {
      id: true,
      name: true,
      price: true,
      images: true,
    },
    where: {
      id,
      status: "published",
    },
  });

  // Unpublished or missing products can't be added to the bag.
  if (!selectedProduct) notFound();

  if (!cart) {
    cart = {
      userId: user.id,
      items: [
        {
          price: selectedProduct.price,
          id: selectedProduct.id,
          imageString: selectedProduct.images[0],
          name: selectedProduct.name,
          quantity: 1,
        },
      ],
    };
  } else {
    const itemIndex = cart.items.findIndex((item) => item.id === id);

    if (itemIndex !== -1) {
      cart.items[itemIndex].quantity += 1;
    } else {
      cart.items.push({
        price: selectedProduct.price,
        id: selectedProduct.id,
        imageString: selectedProduct.images[0],
        name: selectedProduct.name,
        quantity: 1,
      });
    }
  }

  await redis.set(`cart-${user.id}`, cart);

  revalidatePath("/", "layout");
}

export async function deleteItem(formData: FormData) {
  const user = await requireUser("/bag");
  if (!(await limitCart(user.id))) throw new RateLimitError();

  const productId = parseId(formData.get("productId"));

  const cart: Cart | null = await redis.get(`cart-${user.id}`);

  if (cart && cart.items) {
    const updateCart: Cart = {
      userId: user.id,
      items: cart.items.filter((item) => item.id !== productId),
    };

    await redis.set(`cart-${user.id}`, updateCart);
  }

  revalidatePath("/bag");
  revalidatePath("/", "layout");
}
