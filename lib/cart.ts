import "server-only";
import prisma from "@/lib/db";
import { redis } from "@/lib/redis";

/**
 * The bag lives in two Redis hashes per user, keyed by variant id:
 * - `cart:<userId>:qty`   quantity in the bag
 * - `cart:<userId>:price` unit price (cents) when the line was added, used
 *   only to tell the shopper a price changed. Charges always use DB prices.
 *
 * Every write goes through one Lua script, so read-modify-write is atomic and
 * concurrent requests can't lose updates. Both keys expire after 30 idle days.
 */
const TTL_SECONDS = 60 * 60 * 24 * 30;
/** Most pairs of one size a shopper can hold in the bag. */
export const MAX_PER_LINE = 10;

const qtyKey = (userId: string) => `cart:${userId}:qty`;
const priceKey = (userId: string) => `cart:${userId}:price`;

// KEYS: qty hash, price hash. ARGV: variantId, mode ("add"|"set"), amount,
// max, price snapshot, ttl. Returns { previous, now }.
const WRITE_LINE = `
local current = tonumber(redis.call('HGET', KEYS[1], ARGV[1]) or '0')
local wanted = tonumber(ARGV[3])
if ARGV[2] == 'add' then wanted = current + wanted end
local max = tonumber(ARGV[4])
if wanted > max then wanted = max end
if wanted <= 0 then
  redis.call('HDEL', KEYS[1], ARGV[1])
  redis.call('HDEL', KEYS[2], ARGV[1])
  wanted = 0
else
  redis.call('HSET', KEYS[1], ARGV[1], wanted)
  if current == 0 then
    redis.call('HSET', KEYS[2], ARGV[1], ARGV[5])
  end
  redis.call('EXPIRE', KEYS[1], ARGV[6])
  redis.call('EXPIRE', KEYS[2], ARGV[6])
end
return {current, wanted}
`;

async function writeLine(
  userId: string,
  variantId: string,
  mode: "add" | "set",
  amount: number,
  max: number,
  price: number,
) {
  const [previous, now] = (await redis.eval(
    WRITE_LINE,
    [qtyKey(userId), priceKey(userId)],
    [variantId, mode, amount, Math.min(max, MAX_PER_LINE), price, TTL_SECONDS],
  )) as [number, number];
  return { previous: Number(previous), now: Number(now) };
}

/** Add `amount` of a size, capped at its stock. */
export function addToCart(
  userId: string,
  variant: { id: string; stock: number },
  price: number,
  amount = 1,
) {
  return writeLine(userId, variant.id, "add", amount, variant.stock, price);
}

/** Set a line's quantity (0 removes it), capped at its stock. */
export function setCartQuantity(
  userId: string,
  variant: { id: string; stock: number },
  price: number,
  quantity: number,
) {
  return writeLine(userId, variant.id, "set", quantity, variant.stock, price);
}

export async function removeFromCart(userId: string, variantId: string) {
  await Promise.all([
    redis.hdel(qtyKey(userId), variantId),
    redis.hdel(priceKey(userId), variantId),
  ]);
}

export async function clearCart(userId: string) {
  await redis.del(qtyKey(userId), priceKey(userId));
}

/** Total pairs in the bag, for the navbar badge. */
export async function cartCount(userId: string) {
  const quantities: unknown[] = await redis.hvals(qtyKey(userId));
  return quantities.reduce((sum: number, q) => sum + Number(q), 0);
}

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  size: string;
  image: string;
  quantity: number;
  /** Current price, cents. */
  unitPrice: number;
  /** Price when the line was added, cents. */
  addedPrice: number;
  lineTotal: number;
  stock: number;
  priceChanged: boolean;
  overStock: boolean;
};

/**
 * The bag joined with live product data. Lines whose product was unpublished
 * or deleted are dropped (and removed from Redis).
 */
export async function getCart(userId: string) {
  const [quantities, prices] = await Promise.all([
    redis.hgetall<Record<string, number>>(qtyKey(userId)),
    redis.hgetall<Record<string, number>>(priceKey(userId)),
  ]);
  const ids = Object.keys(quantities ?? {});
  if (ids.length === 0) {
    return { lines: [] as CartLine[], subtotal: 0, count: 0, removed: 0 };
  }

  const variants = await prisma.productVariant.findMany({
    where: { id: { in: ids }, product: { status: "published" } },
    include: {
      product: {
        select: { id: true, slug: true, name: true, price: true, images: true },
      },
    },
  });

  const found = new Set(variants.map((variant) => variant.id));
  const gone = ids.filter((id) => !found.has(id));
  if (gone.length > 0) {
    await Promise.all([
      redis.hdel(qtyKey(userId), ...gone),
      redis.hdel(priceKey(userId), ...gone),
    ]);
  }

  const lines: CartLine[] = variants
    .map((variant) => {
      const quantity = Number(quantities![variant.id]);
      const unitPrice = variant.product.price;
      const addedPrice = Number(prices?.[variant.id] ?? unitPrice);
      return {
        variantId: variant.id,
        productId: variant.product.id,
        slug: variant.product.slug,
        name: variant.product.name,
        size: variant.size,
        image: variant.product.images[0],
        quantity,
        unitPrice,
        addedPrice,
        lineTotal: unitPrice * quantity,
        stock: variant.stock,
        priceChanged: addedPrice !== unitPrice,
        overStock: quantity > variant.stock,
      };
    })
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name) ||
        a.size.localeCompare(b.size, undefined, { numeric: true }),
    );

  return {
    lines,
    subtotal: lines.reduce((sum, line) => sum + line.lineTotal, 0),
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    removed: gone.length,
  };
}

/** Accept current prices after the shopper has been shown the change. */
export async function acceptCurrentPrices(userId: string, lines: CartLine[]) {
  const changed = lines.filter((line) => line.priceChanged);
  if (changed.length === 0) return;
  await redis.hset(
    priceKey(userId),
    Object.fromEntries(changed.map((line) => [line.variantId, line.unitPrice])),
  );
}
