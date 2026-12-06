import { buttonVariants } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Skeleton } from "@/components/ui/skeleton";
import Image from "next/image";
import Link from "next/link";
import { Price } from "./Price";

interface iAppProps {
  item: {
    id: string;
    slug: string;
    name: string;
    description: string;
    price: number;
    compareAtPrice: number | null;
    images: string[];
  };
}

export function ProductCard({
  item,
  eager = false,
  headingLevel = 3,
}: iAppProps & { eager?: boolean; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="rounded-lg border">
      <Carousel className="mx-auto w-full" aria-label={`${item.name} photos`}>
        <CarouselContent>
          {item.images.map((image, index) => (
            <CarouselItem key={index}>
              <div className="relative h-60 sm:h-72 md:h-80">
                <Image
                  src={image}
                  alt={`${item.name}, photo ${index + 1} of ${item.images.length}`}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  // Cards above the fold load their cover straight away.
                  loading={eager && index === 0 ? "eager" : "lazy"}
                  className="h-full w-full rounded-lg object-cover object-center"
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious
          className="ml-16"
          aria-label={`Previous photo of ${item.name}`}
        />
        <CarouselNext
          className="mr-16"
          aria-label={`Next photo of ${item.name}`}
        />
      </Carousel>

      <div className="border-t p-4">
        <div className="flex items-center justify-between">
          <Heading className="text-xl font-semibold">{item.name}</Heading>
          <p className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-primary/10 ring-inset [&_s]:text-slate-600">
            <Price price={item.price} compareAtPrice={item.compareAtPrice} />
          </p>
        </div>
        <p
          className="my-5 line-clamp-2 text-sm text-gray-600"
          title={item.description}
        >
          {item.description}
        </p>

        <Link
          href={`/product/${item.slug}`}
          className={buttonVariants({ className: "w-full" })}
        >
          View details<span className="sr-only">: {item.name}</span>
        </Link>
      </div>
    </div>
  );
}

export function LoadingProductCard() {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Skeleton className="h-[320px] w-full rounded-none" />
      <div className="border-t p-4">
        <div className="flex justify-between">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-5 w-10" />
        </div>
        <div className="my-5 space-y-1">
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-full" />
        </div>
        <Skeleton className="h-8 w-full" />
      </div>
    </div>
  );
}
