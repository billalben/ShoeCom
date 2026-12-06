"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { UploadDropzone } from "@/components/dashboard/LazyUploadDropzone";

export const MAX_PRODUCT_IMAGES = 10;

/**
 * Product photos: upload more (appended), move left/right, remove. The first
 * photo is the cover used on cards and in the bag. Removed uploads are
 * deleted from UploadThing when the product is saved (see `editProduct`).
 */
export function ImageManager({
  images,
  onChange,
  name,
}: {
  images: string[];
  onChange: (images: string[]) => void;
  name: string;
}) {
  const move = (from: number, to: number) => {
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };
  const room = MAX_PRODUCT_IMAGES - images.length;

  return (
    <div className="flex flex-col gap-4">
      {images.length > 0 ? (
        <ol
          className="flex flex-wrap gap-4"
          aria-label="Product photos, in display order"
        >
          {images.map((image, index) => {
            const label = `photo ${index + 1}${index === 0 ? " (cover)" : ""}`;
            return (
              <li key={image} className="flex flex-col items-center gap-1">
                <div className="relative">
                  <Image
                    height={100}
                    width={100}
                    src={image}
                    alt={`Product ${label}`}
                    className="h-[100px] w-[100px] rounded-lg border object-cover"
                  />
                  {index === 0 ? (
                    <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 text-[10px] text-white">
                      Cover
                    </span>
                  ) : null}
                  <button
                    onClick={() =>
                      onChange(images.filter((_, i) => i !== index))
                    }
                    type="button"
                    aria-label={`Remove ${label}`}
                    className="absolute -top-3 -right-3 rounded-lg bg-red-500 p-2 text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <XIcon className="h-3 w-3" />
                  </button>
                </div>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={index === 0}
                    aria-label={`Move ${label} earlier`}
                    onClick={() => move(index, index - 1)}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={index === images.length - 1}
                    aria-label={`Move ${label} later`}
                    onClick={() => move(index, index + 1)}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}

      <input type="hidden" name={name} value={JSON.stringify(images)} />

      {room > 0 ? (
        <UploadDropzone
          endpoint="imageUploader"
          onClientUploadComplete={(res) => {
            const added = res.map((file) => file.ufsUrl);
            onChange([...images, ...added].slice(0, MAX_PRODUCT_IMAGES));
            toast.success(
              `${added.length} ${added.length === 1 ? "photo" : "photos"} uploaded.`,
            );
          }}
          onUploadError={(error) => {
            toast.error(`Upload failed: ${error.message}`);
          }}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Maximum of {MAX_PRODUCT_IMAGES} photos. Remove one to add another.
        </p>
      )}
    </div>
  );
}
