import { NotFoundState } from "@/components/ErrorState";

export default function StorefrontNotFound() {
  return (
    <NotFoundState
      title="We couldn't find that"
      message="This product or page doesn't exist or is no longer available."
      href="/products/all"
      label="Browse all products"
    />
  );
}
