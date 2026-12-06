import type { Metadata } from "next";
import { NotFoundState } from "@/components/ErrorState";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <NotFoundState />
    </main>
  );
}
