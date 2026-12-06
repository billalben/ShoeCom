"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useForm } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod/v4";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/SubmitButtons";
import { ProductInventoryFields } from "@/components/dashboard/ProductInventoryFields";
import { ImageManager } from "@/components/dashboard/ImageManager";
import {
  controlProps,
  FieldError,
  FieldHint,
  FormErrors,
} from "@/components/dashboard/FormField";
import { createProduct, editProduct } from "@/app/actions";
import { productSchema } from "@/lib/schemas";
import { centsToDollarInput } from "@/lib/format";
import type { $Enums } from "@/lib/generated/prisma/client";

export type ProductFormData = {
  id: string;
  name: string;
  description: string;
  status: $Enums.ProductStatus;
  price: number;
  images: string[];
  category: $Enums.Category;
  isFeatured: boolean;
  sku: string | null;
  compareAtPrice: number | null;
  variants: { size: string; stock: number }[];
};

const statusItems = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const categoryItems = [
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
  { value: "kids", label: "Kids" },
];

/** Create (no `product`) or edit a product. */
export function ProductForm({ product }: { product?: ProductFormData }) {
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [lastResult, action] = useActionState(
    product ? editProduct : createProduct,
    undefined,
  );
  const [form, fields] = useForm({
    lastResult,
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: productSchema });
    },
    shouldValidate: "onBlur",
    shouldRevalidate: "onInput",
  });

  // After a failed submit, show what was typed; otherwise the saved values.
  const initial = (value: unknown, saved: string | undefined) =>
    lastResult ? (value as string | undefined) : saved;

  return (
    <form id={form.id} onSubmit={form.onSubmit} action={action} noValidate>
      {product ? (
        <input type="hidden" name="productId" value={product.id} />
      ) : null}

      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/products"
          className={buttonVariants({ variant: "outline", size: "icon" })}
          aria-label="Back to products"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-xl font-semibold tracking-tight">
          {product ? `Edit ${product.name}` : "New Product"}
        </h1>
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Product details</CardTitle>
          <CardDescription>
            Fields marked optional can be left empty.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <Label htmlFor={fields.name.id}>Name</Label>
              <Input
                {...controlProps(fields.name)}
                key={fields.name.key}
                type="text"
                defaultValue={initial(fields.name.initialValue, product?.name)}
                className="w-full"
                placeholder="Product Name"
              />
              <FieldError field={fields.name} />
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor={fields.description.id}>Description</Label>
              <Textarea
                {...controlProps(fields.description)}
                key={fields.description.key}
                defaultValue={initial(
                  fields.description.initialValue,
                  product?.description,
                )}
                placeholder="Write your description right here..."
              />
              <FieldError field={fields.description} />
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor={fields.price.id}>Price (USD)</Label>
              <Input
                {...controlProps(fields.price)}
                key={fields.price.key}
                defaultValue={initial(
                  fields.price.initialValue,
                  product ? centsToDollarInput(product.price) : undefined,
                )}
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="129.99"
              />
              <FieldError field={fields.price} />
            </div>

            <ProductInventoryFields
              fields={fields}
              defaults={{
                sku: initial(
                  fields.sku.initialValue,
                  product?.sku ?? undefined,
                ),
                compareAtPrice: initial(
                  fields.compareAtPrice.initialValue,
                  product?.compareAtPrice == null
                    ? undefined
                    : centsToDollarInput(product.compareAtPrice),
                ),
                variants: product?.variants,
              }}
            />

            <div className="flex flex-col gap-3">
              <Label htmlFor={fields.isFeatured.id}>Featured product</Label>
              <Switch
                {...controlProps(fields.isFeatured, { hint: true })}
                key={fields.isFeatured.key}
                defaultChecked={
                  lastResult
                    ? fields.isFeatured.initialValue === "on"
                    : product?.isFeatured
                }
              />
              <FieldHint field={fields.isFeatured}>
                Featured products show on the homepage.
              </FieldHint>
              <FieldError field={fields.isFeatured} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-3">
                <Label htmlFor={fields.status.id}>Status</Label>
                <Select
                  key={fields.status.key}
                  name={fields.status.name}
                  defaultValue={initial(
                    fields.status.initialValue,
                    product?.status ?? "draft",
                  )}
                  items={statusItems}
                >
                  <SelectTrigger
                    id={fields.status.id}
                    aria-invalid={!fields.status.valid || undefined}
                    aria-describedby={
                      fields.status.errors
                        ? `${fields.status.errorId} ${fields.status.descriptionId}`
                        : fields.status.descriptionId
                    }
                  >
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldHint field={fields.status}>
                  Only published products are visible in the store.
                </FieldHint>
                <FieldError field={fields.status} />
              </div>

              <div className="flex flex-col gap-3">
                <Label htmlFor={fields.category.id}>Category</Label>
                <Select
                  key={fields.category.key}
                  name={fields.category.name}
                  defaultValue={initial(
                    fields.category.initialValue,
                    product?.category,
                  )}
                  items={categoryItems}
                >
                  <SelectTrigger
                    id={fields.category.id}
                    aria-invalid={!fields.category.valid || undefined}
                    aria-describedby={
                      fields.category.errors
                        ? fields.category.errorId
                        : undefined
                    }
                  >
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError field={fields.category} />
              </div>
            </div>

            <fieldset
              className="flex flex-col gap-3"
              aria-describedby={`${fields.images.descriptionId}${fields.images.errors ? ` ${fields.images.errorId}` : ""}`}
            >
              <legend className="mb-3 text-sm font-medium">Photos</legend>
              <FieldHint field={fields.images}>
                Up to 10. The first photo is the cover; use the arrows to
                reorder.
              </FieldHint>
              <ImageManager
                key={fields.images.key}
                name={fields.images.name}
                images={images}
                onChange={setImages}
              />
              <FieldError field={fields.images} />
            </fieldset>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-start gap-3">
          <FormErrors errors={form.errors} />
          <SubmitButton text={product ? "Save changes" : "Create Product"} />
        </CardFooter>
      </Card>
    </form>
  );
}
