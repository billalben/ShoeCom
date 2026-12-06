import { z } from "zod";

/**
 * Only accept images hosted by UploadThing (the same hosts `next.config.mjs`
 * allows), so admins can't point the storefront at arbitrary URLs.
 */
export function isUploadThingUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    url.protocol === "https:" &&
    (url.hostname === "utfs.io" || url.hostname.endsWith(".ufs.sh"))
  );
}

/**
 * Images are submitted as a JSON string in a hidden input so the array survives
 * FormData. Conform drops empty fields, so `undefined` is normalised to `"[]"`.
 */
const imageUrls = z.preprocess(
  (value) =>
    value === undefined || value === null || value === "" ? "[]" : value,
  z.string().transform((value, ctx) => {
    let parsed: unknown;

    try {
      parsed = JSON.parse(value);
    } catch {
      ctx.addIssue({ code: "custom", message: "Invalid image data" });
      return z.NEVER;
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "At least one image is required",
      });
      return z.NEVER;
    }

    if (
      parsed.some((url) => typeof url !== "string" || !isUploadThingUrl(url))
    ) {
      ctx.addIssue({ code: "custom", message: "Invalid image URL" });
      return z.NEVER;
    }

    return parsed as string[];
  }),
);

const checkbox = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

export const productSchema = z.object({
  name: z
    .string()
    .min(3, "Name must be at least 3 characters long")
    .max(30, "Name must be at most 30 characters long"),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters long"),
  status: z.enum(["draft", "published", "archived"]),
  // Admins enter dollars ("129.99"); the database stores integer cents.
  price: z.coerce
    .number("Enter a price")
    .min(0.01, "Price must be at least $0.01")
    .max(100000, "Price must be at most $100,000")
    .refine(
      (dollars) => Math.abs(dollars * 100 - Math.round(dollars * 100)) < 1e-6,
      { message: "Use at most two decimal places" },
    )
    .transform((dollars) => Math.round(dollars * 100)),
  images: imageUrls,
  category: z.enum(["men", "women", "kids"]),
  isFeatured: checkbox,
});

export const bannerSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters long"),
  imageString: z
    .string("An image is required")
    .min(1, "An image is required")
    .refine(isUploadThingUrl, "Invalid image URL"),
});
