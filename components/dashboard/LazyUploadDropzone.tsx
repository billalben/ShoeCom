"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/** The UploadThing dropzone is admin-only: load it when a form needs it. */
export const UploadDropzone = dynamic(
  () => import("@/lib/uploadthing").then((mod) => mod.UploadDropzone),
  { ssr: false, loading: () => <Skeleton className="h-52 w-full" /> },
);
