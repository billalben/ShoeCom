"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/** Recharts is large and dashboard-only: load it after the page renders. */
export const LazyChart = dynamic(
  () => import("./Chart").then((mod) => mod.Chart),
  { ssr: false, loading: () => <Skeleton className="h-[400px] w-full" /> },
);
