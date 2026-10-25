"use server";

import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { parseWithZod } from "@conform-to/zod/v4";
import type { SubmissionResult } from "@conform-to/react";
import { z } from "zod";
import { bannerSchema, productSchema } from "@/lib/schemas";
import prisma from "@/lib/db";
import { revalidatePath } from "next/cache";
import { Cart } from "@/lib/types";
import { redis } from "@/lib/redis";

type ActionState = SubmissionResult | undefined;

const idSchema = z.string().min(1, "Missing id");

function revalidateStorefront() {
  // Product and banner changes are visible on every storefront route.
  revalidatePath("/", "layout");
}

export async function createProduct(
  _prevState: ActionState,
  formData: FormData,
) {
  const { getUser } = getKindeServerSession();
  const user = await getUser();

  if (!user || user.email !== process.env.ADMIN_USER_DASHBOARD) {
    redirect("/");
  }

  const submission = parseWithZod(formData, {
    schema: productSchema,
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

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

export async function editProduct(
  _prevState: ActionState,
  formData: FormData,
) {
  const { getUser } = getKindeServerSession();
  const user = await getUser();

  if (!user || user.email !== process.env.ADMIN_USER_DASHBOARD) {
    redirect("/");
  }

  const submission = parseWithZod(formData, {
    schema: productSchema,
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

  const productId = idSchema.parse(formData.get("productId"));

  await prisma.product.update({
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
  });

  revalidatePath("/dashboard/products");
  revalidateStorefront();

  redirect("/dashboard/products");
}

export async function deleteProduct(formData: FormData) {
  const { getUser } = getKindeServerSession();
  const user = await getUser();

  if (!user || user.email !== process.env.ADMIN_USER_DASHBOARD) {
    redirect("/");
  }

  const productId = idSchema.parse(formData.get("productId"));

  await prisma.product.delete({
    where: {
      id: productId,
    },
  });

  revalidatePath("/dashboard/products");
  revalidateStorefront();

  redirect("/dashboard/products");
}

export async function createBanner(
  _prevState: ActionState,
  formData: FormData,
) {
  const { getUser } = getKindeServerSession();
  const user = await getUser();

  if (!user || user.email !== process.env.ADMIN_USER_DASHBOARD) {
    redirect("/");
  }

  const submission = parseWithZod(formData, {
    schema: bannerSchema,
  });

  if (submission.status !== "success") {
    return submission.reply();
  }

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
  const { getUser } = getKindeServerSession();
  const user = await getUser();

  if (!user || user.email !== process.env.ADMIN_USER_DASHBOARD) {
    redirect("/");
  }

  const bannerId = idSchema.parse(formData.get("bannerId"));

  await prisma.banner.delete({
    where: {
      id: bannerId,
    },
  });

  revalidatePath("/dashboard/banner");
  revalidateStorefront();

  redirect("/dashboard/banner");
}

export async function addItem(productId: string) {
  const { getUser } = getKindeServerSession();
  const user = await getUser();

  if (!user) redirect("/");

  const id = idSchema.parse(productId);

  let cart: Cart | null = await redis.get(`cart-${user.id}`);

  const selectedProduct = await prisma.product.findUnique({
    select: {
      id: true,
      name: true,
      price: true,
      images: true,
    },
    where: {
      id,
    },
  });

  if (!selectedProduct) {
    throw new Error("Product not found");
  }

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
  const { getUser } = getKindeServerSession();
  const user = await getUser();

  if (!user) redirect("/");

  const productId = idSchema.parse(formData.get("productId"));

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
