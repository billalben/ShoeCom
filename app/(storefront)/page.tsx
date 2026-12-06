import type { Metadata } from "next";
import { CategoriesSelection } from "@/components/storefront/CategorySelection";
import { FeaturedProducts } from "@/components/storefront/FeaturedProducts";
import { Hero } from "@/components/storefront/Hero";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function IndexPage() {
  return (
    <>
      <h1 className="sr-only">ShoeCom: shoes for men, women and kids</h1>
      <Hero />
      <CategoriesSelection />
      <FeaturedProducts />
    </>
  );
}
