import { cacheLife } from "next/cache";

/** Cached: reading the clock while prerendering needs a cache scope. */
export async function Footer() {
  "use cache";
  cacheLife("days");
  const year = new Date().getFullYear();
  return (
    <footer className="mx-auto my-10 px-4">
      <p className="border-t pt-4 text-center text-xs leading-5 text-gray-700">
        &copy; {year} ShoeCom. All Rights Reserved.
      </p>
    </footer>
  );
}
