/**
 * Idempotent seed: safe to run on a fresh database and on one that already
 * has data. It only fills gaps and never overwrites what an admin changed.
 *
 * - Products are matched by slug. Missing ones are created; existing ones only
 *   get sizes if they have none.
 * - Banners are added only when the table is empty.
 * - Users (one admin, one customer) and sample orders are created only when
 *   SEED_USER_PASSWORD is set, so no known password lands in a shared DB by
 *   accident. Both accounts are pre-verified.
 *
 * Run with `pnpm db:seed`.
 */
import "dotenv/config";
import { computeTotals } from "../lib/pricing";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import {
  PrismaClient,
  type Category,
  type OrderStatus,
} from "../lib/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const images = (folder: string, ext: string[]) =>
  ext.map((e, i) => `/shoes/${folder}/pic-${i + 1}.${e}`);

const ADULT_SIZES = [
  "7",
  "7.5",
  "8",
  "8.5",
  "9",
  "9.5",
  "10",
  "10.5",
  "11",
  "12",
];
const KIDS_SIZES = ["1", "1.5", "2", "2.5", "3", "3.5", "4"];

/** Deterministic, varied stock so some sizes are low or sold out. */
const stockFor = (sizes: string[], seed: number) =>
  sizes.map((size, i) => ({ size, stock: (seed * 7 + i * 5) % 13 }));

const catalog: {
  slug: string;
  sku: string;
  name: string;
  description: string;
  category: Category;
  price: number;
  compareAtPrice?: number;
  isFeatured: boolean;
  images: string[];
  color: string;
  sizes: { size: string; stock: number }[];
}[] = [
  {
    slug: "nike-air-max-plus",
    sku: "NK-AMP-001",
    name: "Nike Air Max Plus",
    description:
      "Tuned Air cushioning, a breathable mesh upper and the wavy TPU cage that made the original a '90s icon.",
    category: "women",
    price: 21000,
    isFeatured: true,
    images: images("airmax-plus", ["png", "png", "png", "png", "png"]),
    color: "Pale Coral",
    sizes: stockFor(ADULT_SIZES, 1),
  },
  {
    slug: "ultraboost-dna-5-0",
    sku: "AD-UBK-050",
    name: "ULTRABOOST DNA 5.0",
    description:
      "A lighter Boost midsole and a snug knit upper sized for growing feet, with a Continental rubber outsole for grip.",
    category: "kids",
    price: 12000,
    compareAtPrice: 15000,
    isFeatured: true,
    images: images("ultra-kids", ["avif", "avif", "avif", "avif", "avif"]),
    color: "Core Black",
    sizes: stockFor(KIDS_SIZES, 2),
  },
  {
    slug: "nike-vapor",
    sku: "NK-VAP-014",
    name: "Nike Vapor",
    description:
      "A low-profile training shoe with a responsive foam midsole and a stable heel for quick changes of direction.",
    category: "men",
    price: 20000,
    isFeatured: true,
    images: images("vapor", ["jpeg", "png", "jpeg", "png", "png"]),
    color: "White / Volt",
    sizes: stockFor(ADULT_SIZES, 3),
  },
  {
    slug: "ultraboost",
    sku: "AD-UB-ATR",
    name: "ULTRABOOST",
    description:
      "Full-length Boost cushioning for daily miles, with a Primeknit upper that stretches where your foot needs it.",
    category: "men",
    price: 18000,
    compareAtPrice: 19000,
    isFeatured: true,
    images: images("ultraboostatr", ["avif", "avif", "avif", "avif", "avif"]),
    color: "Cloud White",
    sizes: stockFor(ADULT_SIZES, 4),
  },
];

async function seedProducts() {
  for (const item of catalog) {
    const { sizes, color, ...product } = item;
    const existing = await prisma.product.findUnique({
      where: { slug: product.slug },
      select: { id: true, _count: { select: { variants: true } } },
    });

    if (!existing) {
      await prisma.product.create({
        data: {
          ...product,
          status: "published",
          variants: {
            create: sizes.map((s) => ({
              ...s,
              color,
              sku: `${product.sku}-${s.size}`,
            })),
          },
        },
      });
      console.log(`+ product ${product.slug}`);
    } else if (existing._count.variants === 0) {
      // Existing product without sizes: add them, leave everything else.
      await prisma.productVariant.createMany({
        data: sizes.map((s) => ({ ...s, color, productId: existing.id })),
      });
      console.log(`~ sizes for ${product.slug}`);
    }
  }
}

async function seedBanners() {
  if ((await prisma.banner.count()) > 0) return;
  await prisma.banner.createMany({
    data: [
      {
        title: "Ultra Boost",
        imageString: "/shoes/ultraboostatr/pic-1.avif",
        linkUrl: "/product/ultraboost",
        sortOrder: 0,
      },
      {
        title: "Ultra Kids",
        imageString: "/shoes/ultra-kids/pic-1.avif",
        linkUrl: "/products/kids",
        sortOrder: 1,
      },
    ],
  });
  console.log("+ banners");
}

async function upsertUser(
  email: string,
  name: string,
  role: "admin" | "customer",
  password: string,
) {
  const found = await prisma.user.findUnique({ where: { email } });
  if (found) return found;

  const id = randomUUID();
  const user = await prisma.user.create({
    data: {
      id,
      email,
      name,
      role,
      emailVerified: true,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: id,
          providerId: "credential",
          password: await hashPassword(password),
        },
      },
    },
  });
  console.log(`+ ${role} ${email}`);
  return user;
}

async function seedUsersAndOrders(password: string) {
  await upsertUser("admin@shoecom.test", "Store Admin", "admin", password);
  const customer = await upsertUser(
    "customer@shoecom.test",
    "Sam Customer",
    "customer",
    password,
  );

  if ((await prisma.order.count({ where: { userId: customer.id } })) > 0) {
    return;
  }

  const products = await prisma.product.findMany({
    where: { slug: { in: catalog.map((c) => c.slug) } },
    include: { variants: true },
  });

  // One order a day for the last week, so the dashboard chart has data.
  const statuses: OrderStatus[] = ["paid", "fulfilled", "pending", "cancelled"];
  for (let day = 0; day < 7; day++) {
    const product = products[day % products.length];
    const variant = product.variants[day % product.variants.length];
    const quantity = (day % 2) + 1;
    const lineTotal = product.price * quantity;
    const totals = computeTotals(lineTotal);

    await prisma.order.create({
      data: {
        userId: customer.id,
        status: statuses[day % statuses.length],
        amount: totals.total,
        subtotal: totals.subtotal,
        shipping: totals.shipping,
        tax: totals.tax,
        contactEmail: customer.email,
        createdAt: new Date(Date.now() - day * 24 * 60 * 60 * 1000),
        shippingName: customer.name,
        shippingLine1: "1 Market Street",
        shippingCity: "San Francisco",
        shippingState: "CA",
        shippingPostalCode: "94105",
        shippingCountry: "US",
        items: {
          create: {
            productId: product.id,
            variantId: variant?.id,
            productName: product.name,
            size: variant?.size,
            quantity,
            unitPrice: product.price,
            lineTotal,
          },
        },
      },
    });
  }
  console.log("+ 7 sample orders");
}

async function main() {
  await seedProducts();
  await seedBanners();

  const password = process.env.SEED_USER_PASSWORD;
  if (password) {
    if (password.length < 8) {
      throw new Error("SEED_USER_PASSWORD must be at least 8 characters");
    }
    await seedUsersAndOrders(password);
  } else {
    console.log("SEED_USER_PASSWORD not set: skipping users and orders");
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
