import type { MetadataRoute } from "next";
import { getSiteOrigin } from "@/features/marketing/metadata/site-metadata";

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/dashboard/"] },
    ...(origin ? { sitemap: new URL("/sitemap.xml", origin).toString() } : {}),
  };
}
