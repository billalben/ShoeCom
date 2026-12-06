import prisma from "@/lib/db";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

async function getData() {
  const data = await prisma.banner.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return data;
}

export async function Hero() {
  const data = await getData();

  // No active banners: a simple branded hero instead of an empty carousel.
  if (data.length === 0) {
    return (
      <section className="flex h-[45vh] flex-col items-center justify-center gap-4 rounded-xl bg-primary/10 px-6 text-center sm:h-[55vh]">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
          Find your next pair
        </h1>
        <p className="max-w-md text-muted-foreground">
          Running, training and everyday shoes for men, women and kids.
        </p>
        <Link href="/products/all" className={buttonVariants({ size: "lg" })}>
          Shop all shoes
        </Link>
      </section>
    );
  }

  return (
    <Carousel aria-label="Featured banners">
      <CarouselContent>
        {data.map((item, index) => (
          <CarouselItem key={item.id}>
            <div className="relative h-[45vh] sm:h-[55vh] md:h-[70vh] lg:h-[80vh]">
              <Image
                alt={item.title}
                src={item.imageString}
                fill
                sizes="(min-width: 1280px) 1280px, 100vw"
                priority={index === 0}
                className="h-full w-full rounded-xl object-cover"
              />
              <div className="absolute top-6 left-6 rounded-xl bg-neutral-500/75 px-4 py-2 text-white shadow-lg transition-transform hover:scale-105">
                <h2 className="text-base font-bold tracking-wide lg:text-2xl">
                  {item.linkUrl ? (
                    <Link
                      href={item.linkUrl}
                      className="after:absolute after:inset-0"
                    >
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                </h2>
              </div>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      {data.length > 1 ? (
        <>
          <CarouselPrevious className="ml-16" aria-label="Previous banner" />
          <CarouselNext className="mr-16" aria-label="Next banner" />
        </>
      ) : null}
    </Carousel>
  );
}
