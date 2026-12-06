"use client";

import { createBanner } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButtons";
import { UploadDropzone } from "@/components/dashboard/LazyUploadDropzone";
import { bannerSchema } from "@/lib/schemas";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  controlProps,
  FieldError,
  FieldHint,
  FormErrors,
} from "@/components/dashboard/FormField";
import { useForm } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod/v4";
import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { toast } from "sonner";

export default function CreateBannerRoute() {
  const [image, setImage] = useState<string | undefined>(undefined);
  const [lastResult, action] = useActionState(createBanner, undefined);

  const [form, fields] = useForm({
    lastResult,

    onValidate({ formData }) {
      return parseWithZod(formData, { schema: bannerSchema });
    },

    shouldValidate: "onBlur",
    shouldRevalidate: "onInput",
  });

  return (
    <form id={form.id} onSubmit={form.onSubmit} action={action} noValidate>
      <div className="flex items-center gap-x-4">
        <Link
          href="/dashboard/banner"
          className={buttonVariants({ variant: "outline", size: "icon" })}
          aria-label="Back to banners"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-xl font-semibold tracking-tight">New Banner</h1>
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Banner details</CardTitle>
          <CardDescription>
            Banners rotate at the top of the homepage.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-y-6">
            <div className="flex flex-col gap-3">
              <Label htmlFor={fields.title.id}>Title</Label>
              <Input
                {...controlProps(fields.title)}
                key={fields.title.key}
                defaultValue={fields.title.initialValue}
                type="text"
                placeholder="Summer sale"
              />
              <FieldError field={fields.title} />
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor={fields.linkUrl.id}>Link (optional)</Label>
              <Input
                {...controlProps(fields.linkUrl, { hint: true })}
                key={fields.linkUrl.key}
                defaultValue={fields.linkUrl.initialValue as string | undefined}
                placeholder="/products/men"
              />
              <FieldHint field={fields.linkUrl}>
                A page in this store, such as /products/men.
              </FieldHint>
              <FieldError field={fields.linkUrl} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-3">
                <Label htmlFor={fields.sortOrder.id}>Sort order</Label>
                <Input
                  {...controlProps(fields.sortOrder, { hint: true })}
                  key={fields.sortOrder.key}
                  defaultValue={
                    (fields.sortOrder.initialValue as string | undefined) ?? "0"
                  }
                  type="number"
                  min="0"
                  step="1"
                />
                <FieldHint field={fields.sortOrder}>
                  Lower numbers show first.
                </FieldHint>
                <FieldError field={fields.sortOrder} />
              </div>
              <div className="flex flex-col gap-3">
                <Label htmlFor={fields.isActive.id}>Show on homepage</Label>
                <Switch
                  {...controlProps(fields.isActive)}
                  key={fields.isActive.key}
                  defaultChecked={
                    lastResult ? fields.isActive.initialValue === "on" : true
                  }
                />
                <FieldError field={fields.isActive} />
              </div>
            </div>

            <fieldset
              className="flex flex-col gap-3"
              aria-describedby={
                fields.imageString.errors
                  ? fields.imageString.errorId
                  : undefined
              }
            >
              <legend className="mb-3 text-sm font-medium">Image</legend>
              <input
                type="hidden"
                value={image ?? ""}
                key={fields.imageString.key}
                name={fields.imageString.name}
              />
              {image !== undefined ? (
                <div className="flex flex-col items-start gap-2">
                  <Image
                    src={image}
                    alt="Banner image preview"
                    width={200}
                    height={200}
                    className="h-[200px] w-[200px] rounded-lg border object-cover"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setImage(undefined)}
                  >
                    Replace image
                  </Button>
                </div>
              ) : (
                <UploadDropzone
                  onClientUploadComplete={(res) => {
                    setImage(res[0].ufsUrl);
                    toast.success("Image uploaded.");
                  }}
                  onUploadError={(error) => {
                    toast.error(`Upload failed: ${error.message}`);
                  }}
                  endpoint="bannerImageRoute"
                />
              )}

              <FieldError field={fields.imageString} />
            </fieldset>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-start gap-3">
          <FormErrors errors={form.errors} />
          <SubmitButton text="Create Banner" />
        </CardFooter>
      </Card>
    </form>
  );
}
