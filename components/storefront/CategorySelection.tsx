import Image from "next/image";
import Link from "next/link";

const tiles = [
  {
    href: "/products/all",
    label: "All Products",
    image: "/all.webp",
    position: "object-center",
  },
  {
    href: "/products/men",
    label: "Men",
    image: "/men.webp",
    position: "object-top",
  },
  {
    href: "/products/women",
    label: "Women",
    image: "/women.webp",
    position: "object-top",
  },
  {
    href: "/products/kids",
    label: "Kids",
    image: "/shoes/ultra-kids/pic-1.avif",
    position: "object-center",
  },
];

export function CategoriesSelection() {
  return (
    <section className="py-16 sm:py-24" aria-labelledby="categories-heading">
      <div className="flex items-center justify-between">
        <h2
          id="categories-heading"
          className="text-2xl font-extrabold tracking-tight"
        >
          Shop by Category
        </h2>
        <Link
          className="text-sm font-semibold text-primary hover:text-primary/80"
          href="/products/all"
        >
          Browse all products &rarr;
        </Link>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-4 md:gap-6">
        {tiles.map((tile) => (
          <li key={tile.href}>
            {/* The whole tile is one link. */}
            <Link
              href={tile.href}
              className="group relative block aspect-square overflow-hidden rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none md:aspect-[4/3]"
            >
              <Image
                src={tile.image}
                fill
                sizes="(min-width: 768px) 50vw, 50vw"
                className={`object-cover ${tile.position} transition-transform duration-300 motion-safe:group-hover:scale-105`}
                alt=""
              />
              <div className="absolute inset-0 bg-linear-to-b from-transparent to-black opacity-55" />
              <div className="absolute bottom-0 w-full p-4 sm:p-6">
                <h3 className="font-semibold text-white">{tile.label}</h3>
                <p className="mt-1 text-sm text-white">Shop now</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
