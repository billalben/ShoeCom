import { z } from "zod";

/**
 * Images must be hosted by UploadThing (the hosts `next.config.mjs` allows) or
 * be a static file under `/shoes/` in `public` (used by the seed data), so
 * admins can't point the storefront at arbitrary URLs.
 */
export function isAllowedImageUrl(value: string) {
  if (/^\/shoes\/[\w./-]+\.(png|jpe?g|webp|avif)$/i.test(value)) {
    return !value.includes("..");
  }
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
 * Lists (images, sizes) are submitted as a JSON string in a hidden input so
 * the array survives FormData. Conform drops empty fields, so `undefined` is
 * normalised to `"[]"`.
 */
function jsonArray<T extends z.ZodType>(item: T, invalidMessage: string) {
  return z.preprocess(
    (value) =>
      value === undefined || value === null || value === "" ? "[]" : value,
    z
      .string()
      .transform((value, ctx) => {
        try {
          return JSON.parse(value) as unknown;
        } catch {
          ctx.addIssue({ code: "custom", message: invalidMessage });
          return z.NEVER;
        }
      })
      .pipe(z.array(item, invalidMessage)),
  );
}

const imageUrls = jsonArray(
  z.string().refine(isAllowedImageUrl),
  "Invalid image URL",
)
  .refine((images) => images.length > 0, "At least one image is required")
  .refine((images) => images.length <= 10, "No more than 10 images")
  .refine(
    (images) => new Set(images).size === images.length,
    "The same image is listed twice",
  );

export const SIZE_MAX_LENGTH = 10;

export const variantsSchema = jsonArray(
  z.object({
    size: z
      .string()
      .trim()
      .min(1, "Every row needs a size")
      .max(SIZE_MAX_LENGTH, `Sizes are at most ${SIZE_MAX_LENGTH} characters`),
    stock: z.coerce
      .number("Stock must be a number")
      .int("Stock must be a whole number")
      .min(0, "Stock can't be negative")
      .max(100000, "Stock is at most 100,000"),
  }),
  "Invalid sizes",
)
  .refine((rows) => rows.length > 0, "Add at least one size")
  .refine((rows) => rows.length <= 30, "At most 30 sizes")
  .refine(
    (rows) =>
      new Set(rows.map((row) => row.size.toLowerCase())).size === rows.length,
    "Each size can only appear once",
  );

/** Admins type dollars ("129.99"); the database stores integer cents. */
function dollarsToCents(label: string) {
  return z.coerce
    .number(`Enter ${label}`)
    .min(0.01, `${label} must be at least $0.01`)
    .max(100000, `${label} must be at most $100,000`)
    .refine(
      (dollars) => Math.abs(dollars * 100 - Math.round(dollars * 100)) < 1e-6,
      { message: "Use at most two decimal places" },
    )
    .transform((dollars) => Math.round(dollars * 100));
}

const checkbox = z.preprocess(
  (value) => value === "on" || value === "true" || value === true,
  z.boolean(),
);

export const productSchema = z
  .object({
    name: z
      .string()
      .min(3, "Name must be at least 3 characters long")
      .max(30, "Name must be at most 30 characters long"),
    description: z
      .string()
      .min(10, "Description must be at least 10 characters long"),
    status: z.enum(["draft", "published", "archived"]),
    price: dollarsToCents("Price"),
    compareAtPrice: dollarsToCents("Compare-at price").optional(),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9-]{3,40}$/, "SKU: 3–40 letters, numbers or dashes")
      .optional(),
    images: imageUrls,
    category: z.enum(["men", "women", "kids"]),
    isFeatured: checkbox,
    variants: variantsSchema,
  })
  .refine(
    (product) =>
      product.compareAtPrice === undefined ||
      product.compareAtPrice > product.price,
    {
      path: ["compareAtPrice"],
      message: "Compare-at price must be higher than the price",
    },
  );

export const bannerSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters long"),
  imageString: z
    .string("An image is required")
    .min(1, "An image is required")
    .refine(isAllowedImageUrl, "Invalid image URL"),
  linkUrl: z
    .string()
    .trim()
    .refine(
      (value) =>
        (value.startsWith("/") && !value.startsWith("//")) ||
        value.startsWith("https://"),
      "Use a path like /products/men or an https:// link",
    )
    .optional(),
  isActive: checkbox,
  sortOrder: z.coerce
    .number("Sort order must be a number")
    .int("Sort order must be a whole number")
    .min(0, "Sort order can't be negative")
    .max(1000, "Sort order is at most 1000")
    .default(0),
});

export const SHIPPING_COUNTRIES = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "GB", label: "United Kingdom" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
  { value: "AU", label: "Australia" },
] as const;

const requiredText = (label: string, max = 100) =>
  z
    .string(`Enter ${label}`)
    .trim()
    .min(1, `Enter ${label}`)
    .max(max, `${label[0].toUpperCase()}${label.slice(1)} is too long`);

export const checkoutSchema = z.object({
  /** Generated when the checkout page renders; makes resubmits idempotent. */
  idempotencyKey: z.uuid(),
  contactEmail: z.email("Enter a valid email address").max(254),
  contactPhone: z
    .string()
    .trim()
    .regex(/^[+\d][\d ()-]{6,19}$/, "Enter a valid phone number")
    .optional(),
  shippingName: requiredText("your full name"),
  shippingLine1: requiredText("a street address", 200),
  shippingLine2: z.string().trim().max(200).optional(),
  shippingCity: requiredText("a city"),
  shippingState: z.string().trim().max(100).optional(),
  shippingPostalCode: requiredText("a postal code", 20),
  shippingCountry: z.enum(
    SHIPPING_COUNTRIES.map((country) => country.value),
    "Choose a country",
  ),
});
