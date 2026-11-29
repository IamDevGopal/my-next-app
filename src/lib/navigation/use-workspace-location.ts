"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/* Workspace selection belongs to browser history; transient form drafts stay local. */
export function useWorkspaceLocation() {
  const params = useSearchParams();
  const pathname = usePathname() ?? "/dashboard";
  const router = useRouter();
  const query = params?.toString() ?? "";
  const href = useCallback((changes: Record<string, string | null>) => {
    const next = new URLSearchParams(query);
    Object.entries(changes).forEach(([key, value]) => { if (value === null || value === "") next.delete(key); else next.set(key, value); });
    return pathname + (next.size ? "?" + next.toString() : "");
  }, [pathname, query]);
  const update = useCallback((changes: Record<string, string | null>, replace = false, preserveHash = false) => {
    const destination = href(changes) + (preserveHash && typeof window !== "undefined" ? window.location.hash : "");
    if (destination === pathname + (query ? "?" + query : "")) return;
    if (replace) router.replace(destination, { scroll: false }); else router.push(destination, { scroll: false });
  }, [href, pathname, query, router]);
  return { params, href, update };
}
