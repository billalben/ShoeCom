"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

/** Product gallery: main image with prev/next, plus keyboard-usable thumbnails. */
export function ImageSlider({
  images,
  name,
}: {
  images: string[];
  name: string;
}) {
  const [index, setIndex] = useState(0);
  const count = images.length;
  const go = (next: number) => setIndex((next + count) % count);

  return (
    <div
      className="space-y-6"
      role="region"
      aria-roledescription="carousel"
      aria-label={`${name} photos`}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(index - 1);
        if (event.key === "ArrowRight") go(index + 1);
      }}
    >
      <div className="relative overflow-hidden rounded-lg">
        <Image
          width={600}
          height={600}
          // The main photo is the LCP element: fetch it first.
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 768px) 50vw, 100vw"
          src={images[index]}
          alt={`${name}, photo ${index + 1} of ${count}`}
          className="h-full max-h-[600px] w-full max-w-[600px] border object-cover"
        />

        {count > 1 ? (
          <div className="absolute inset-0 flex items-center justify-between px-4">
            <Button
              onClick={() => go(index - 1)}
              variant="ghost"
              size="icon"
              aria-label="Previous photo"
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>
            <Button
              onClick={() => go(index + 1)}
              variant="ghost"
              size="icon"
              aria-label="Next photo"
            >
              <ChevronRight className="h-6 w-6" />
            </Button>
          </div>
        ) : null}
      </div>

      {count > 1 ? (
        <div className="flex flex-wrap items-center justify-start gap-4">
          {images.map((image, i) => (
            <button
              type="button"
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1} of ${count}`}
              aria-current={i === index ? "true" : undefined}
              className={cn(
                "w-full max-w-24 overflow-hidden rounded-lg border-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none",
                i === index ? "border-primary" : "border-gray-200",
              )}
            >
              <Image
                src={image}
                alt=""
                width={100}
                height={100}
                className="h-[100px] w-[100px] object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
