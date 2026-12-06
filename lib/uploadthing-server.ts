import "server-only";
import { UTApi } from "uploadthing/server";
import prisma from "@/lib/db";

/** The file key in an UploadThing URL (`https://<app>.ufs.sh/f/<key>`). */
export function uploadThingKey(url: string) {
  try {
    const { hostname, pathname } = new URL(url);
    if (hostname !== "utfs.io" && !hostname.endsWith(".ufs.sh")) return null;
    const match = /^\/f\/([^/]+)$/.exec(pathname);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/**
 * Delete images that were removed from a product or banner, unless another
 * product or banner still uses them. Best effort: run it after the DB change
 * has committed (with `after()`), and a failure only leaves an orphan file.
 */
export async function deleteUnusedImages(urls: string[]) {
  const candidates = [...new Set(urls)].filter((url) => uploadThingKey(url));
  if (candidates.length === 0 || !process.env.UPLOADTHING_TOKEN) return;

  const [products, banners] = await Promise.all([
    prisma.product.findMany({
      where: { images: { hasSome: candidates } },
      select: { images: true },
    }),
    prisma.banner.findMany({
      where: { imageString: { in: candidates } },
      select: { imageString: true },
    }),
  ]);
  const inUse = new Set([
    ...products.flatMap((product) => product.images),
    ...banners.map((banner) => banner.imageString),
  ]);
  const keys = candidates
    .filter((url) => !inUse.has(url))
    .map((url) => uploadThingKey(url)!);
  if (keys.length === 0) return;

  try {
    await new UTApi().deleteFiles(keys);
  } catch (error) {
    console.error("UploadThing cleanup failed", { keys, error });
  }
}
