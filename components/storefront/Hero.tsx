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

async function getData() {
  const data = await prisma.banner.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return data;
}

export async function Hero() {
  const data = await getData();

  return (
    <Carousel>
      <CarouselContent>
        {data.map((item) => (
          <CarouselItem key={item.id}>
            <div className="relative h-[45vh] sm:h-[55vh] md:h-[70vh] lg:h-[80vh]">
              <Image
                alt="Banner Image"
                src={item.imageString}
                fill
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
      <CarouselPrevious className="ml-16" />
      <CarouselNext className="mr-16" />
    </Carousel>
  );
}
