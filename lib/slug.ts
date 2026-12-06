import "server-only";
import prisma from "@/lib/db";

/** "Nike Air Max Plus" -> "nike-air-max-plus" (same rule as the backfill migration). */
export function slugify(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "product";
}

/**
 * A slug for `name` that no other product uses. Slugs stay fixed after
 * creation so shared links keep working when a product is renamed.
 */
export async function uniqueProductSlug(name: string) {
  const base = slugify(name);
  const taken = new Set(
    (
      await prisma.product.findMany({
        where: { slug: { startsWith: base } },
        select: { slug: true },
      })
    ).map((product) => product.slug),
  );

  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}
