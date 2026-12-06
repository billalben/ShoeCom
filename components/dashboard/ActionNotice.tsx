"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { NOTICES, type Notice } from "@/lib/notices";

/**
 * Dashboard actions redirect with `?notice=<code>`. Show it as a toast once,
 * then drop the param so a refresh or back button doesn't repeat it.
 */
export function ActionNotice() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const code = params.get("notice");

  useEffect(() => {
    if (!code) return;
    const notice = NOTICES[code as Notice];
    if (notice) {
      // A fixed id: Strict Mode runs effects twice in dev, show it once.
      const options = { id: `notice-${code}` };
      if (notice.kind === "error") toast.error(notice.message, options);
      else toast.success(notice.message, options);
    }
    const rest = new URLSearchParams(params);
    rest.delete("notice");
    const qs = rest.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [code, params, pathname, router]);

  return null;
}
