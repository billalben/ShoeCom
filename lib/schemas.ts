import { z } from "zod";

/**
 * Images are submitted as a JSON string in a hidden input so the array survives
 * FormData. Conform drops empty fields, so `undefined` is normalised to `"[]"`.
 */
const imageUrls = z.preprocess(
  (value) => (value === undefined || value === null || value === "" ? "[]" : value),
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

    if (parsed.some((url) => typeof url !== "string" || url.length === 0)) {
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
  price: z.coerce
    .number()
    .int("Price must be a whole number")
    .min(1, "Price must be at least 1")
    .max(100000, "Price must be less than 100000"),
  images: imageUrls,
  category: z.enum(["men", "women", "kids"]),
  isFeatured: checkbox,
});

export const bannerSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters long"),
  imageString: z
    .string("An image is required")
    .min(1, "An image is required"),
});
