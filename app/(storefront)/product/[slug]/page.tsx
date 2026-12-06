import { ImageSlider } from "@/components/storefront/ImageSlider";
import { Breadcrumbs } from "@/components/storefront/Breadcrumbs";
import { RelatedProducts } from "@/components/storefront/RelatedProducts";
import prisma from "@/lib/db";
import { CATEGORIES, getProductBySlug, getPublishedSlugs } from "@/lib/catalog";
import { notFound, permanentRedirect } from "next/navigation";
import { AddToBagForm } from "@/components/storefront/AddToBagForm";
import { bySize } from "@/lib/format";
import { Price } from "@/components/storefront/Price";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl, SITE } from "@/lib/site";
import type { Metadata } from "next";

const categoryLabel = (category: keyof typeof CATEGORIES) =>
  category === "all"
    ? "All"
    : CATEGORIES[category].replace("Products for ", "");

const excerpt = (text: string, max = 155) =>
  text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };

  const path = `/product/${product.slug}`;
  const description = excerpt(product.description);
  return {
    title: product.name,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      title: product.name,
      description,
      images: product.images
        .slice(0, 1)
        .map((url) => ({ url, alt: product.name })),
    },
  };
}

async function getData(slug: string) {
  // Drafts and archived products are not public, even by direct link.
  const data = await getProductBySlug(slug);
  if (!data) {
    // Links from before slugs existed used the product id: send them on.
    const legacy = await prisma.product.findFirst({
      where: { id: slug, status: "published" },
      select: { slug: true },
    });
    if (legacy) permanentRedirect(`/product/${legacy.slug}`);
    notFound();
  }
  return data;
}

/** Prerender every published product at build; new ones render on demand. */
export async function generateStaticParams() {
  const slugs = await getPublishedSlugs();
  // Cache Components needs at least one param. With an empty catalog, build
  // a placeholder (it renders the 404 page); real products render on demand.
  return slugs.length > 0
    ? slugs.map((slug) => ({ slug }))
    : [{ slug: "no-products-yet" }];
}

export default async function ProductRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getData(slug);
  const color = data.variants.find((variant) => variant.color)?.color;

  const path = `/product/${data.slug}`;
  const inStock = data.variants.some((variant) => variant.stock > 0);
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: data.name,
    description: data.description,
    image: data.images.map((image) => absoluteUrl(image)),
    url: absoluteUrl(path),
    ...(color ? { color } : {}),
    brand: { "@type": "Brand", name: SITE.name },
    offers: {
      "@type": "Offer",
      url: absoluteUrl(path),
      priceCurrency: "USD",
      price: (data.price / 100).toFixed(2),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Home", path: "/" },
      {
        name: categoryLabel(data.category),
        path: `/products/${data.category}`,
      },
      { name: data.name, path },
    ].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };

  return (
    <>
      <JsonLd data={productLd} />
      <JsonLd data={breadcrumbLd} />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          {
            label: categoryLabel(data.category),
            href: `/products/${data.category}`,
          },
          { label: data.name },
        ]}
      />
      <div className="grid items-start gap-6 py-6 md:grid-cols-2 lg:gap-x-16">
        <ImageSlider images={data.images} name={data.name} />

        <div>
          <h1 className="text-3xl font-extrabold tracking-wide text-gray-900 uppercase">
            {data.name}
          </h1>
          <p className="mt-3 text-2xl text-gray-900">
            <Price price={data.price} compareAtPrice={data.compareAtPrice} />
          </p>
          {color ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Colour: <span className="text-foreground">{color}</span>
            </p>
          ) : null}
          <p className="mt-6 text-base text-gray-700">{data.description}</p>

          <AddToBagForm
            slug={data.slug}
            variants={[...data.variants].sort(bySize)}
          />
        </div>
      </div>

      <RelatedProducts productId={data.id} category={data.category} />
    </>
  );
}
