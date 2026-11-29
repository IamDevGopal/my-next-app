import type { MetadataRoute } from "next";
import { sitePages } from "@/features/marketing/content/site-navigation";
import { getSiteOrigin } from "@/features/marketing/metadata/site-metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteOrigin();
  /* Emit no guessed domain or private workspace URLs before deployment config exists. */
  if (!origin) return [];
  return Object.values(sitePages).map(page => ({
    url: new URL(page.href, origin).toString(),
    priority: page.href === "/" ? 1 : 0.7,
  }));
}
