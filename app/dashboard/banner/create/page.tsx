"use client";

import { createBanner } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButtons";
import { UploadDropzone } from "@/lib/uploadthing";
import { bannerSchema } from "@/lib/schemas";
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
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useForm } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod/v4";
import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useActionState } from "react";

export default function CreateBannerRoute() {
  const [image, setImages] = useState<string | undefined>(undefined);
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
    <form id={form.id} onSubmit={form.onSubmit} action={action}>
      <div className="flex items-center gap-x-4">
        <Link
          href="/dashboard/banner"
          className={buttonVariants({ variant: "outline", size: "icon" })}
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-xl font-semibold tracking-tight">New Banner</h1>
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Banner Details</CardTitle>
          <CardDescription>Create your banner right here</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-y-6">
            <div className="flex flex-col gap-3">
              <Label>Name</Label>
              <Input
                name={fields.title.name}
                key={fields.title.key}
                defaultValue={fields.title.initialValue}
                type="text"
                placeholder="Create title for Banner"
              />
              <p className="text-red-500">{fields.title.errors}</p>
            </div>

            <div className="flex flex-col gap-3">
              <Label htmlFor="banner-link">Link (optional)</Label>
              <Input
                id="banner-link"
                name={fields.linkUrl.name}
                key={fields.linkUrl.key}
                defaultValue={fields.linkUrl.initialValue as string | undefined}
                placeholder="/products/men"
              />
              <p className="text-red-500">{fields.linkUrl.errors}</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-3">
                <Label htmlFor="banner-sort">Sort order</Label>
                <Input
                  id="banner-sort"
                  name={fields.sortOrder.name}
                  key={fields.sortOrder.key}
                  defaultValue={
                    (fields.sortOrder.initialValue as string | undefined) ?? "0"
                  }
                  type="number"
                  min="0"
                  step="1"
                />
                <p className="text-sm text-muted-foreground">
                  Lower numbers show first.
                </p>
                <p className="text-red-500">{fields.sortOrder.errors}</p>
              </div>
              <div className="flex flex-col gap-3">
                <Label htmlFor="banner-active">Show on homepage</Label>
                <Switch
                  id="banner-active"
                  name={fields.isActive.name}
                  key={fields.isActive.key}
                  defaultChecked
                />
                <p className="text-red-500">{fields.isActive.errors}</p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Label>Image</Label>
              <input
                type="hidden"
                value={image ?? ""}
                key={fields.imageString.key}
                name={fields.imageString.name}
              />
              {image !== undefined ? (
                <Image
                  src={image}
                  alt="Product Image"
                  width={200}
                  height={200}
                  className="h-[200px] w-[200px] rounded-lg border object-cover"
                />
              ) : (
                <UploadDropzone
                  onClientUploadComplete={(res) => {
                    setImages(res[0].ufsUrl);
                  }}
                  onUploadError={() => {
                    alert("Something went wrong");
                  }}
                  endpoint="bannerImageRoute"
                />
              )}

              <p className="text-red-500">{fields.imageString.errors}</p>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-start gap-3">
          {form.errors ? (
            <p role="alert" className="text-sm text-red-500">
              {form.errors.join(" ")}
            </p>
          ) : null}
          <SubmitButton text="Create Banner" />
        </CardFooter>
      </Card>
    </form>
  );
}
