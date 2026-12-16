import type { Metadata } from "next";
import { sitePages, type PublicPage } from "../content/site-navigation";

/* An explicit deployment origin avoids inventing a canonical production domain. */
export function getSiteOrigin(): string | null {
  const value = process.env.SITE_URL?.trim();
  if (!value) return null;
  const url = new URL(value);
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "SITE_URL must be an HTTP(S) origin without credentials, a path or query parameters.",
    );
  }
  return url.origin;
}

export function publicPageMetadata(key: PublicPage): Metadata {
  const page = sitePages[key];
  const origin = getSiteOrigin();
  return {
    title: page.title,
    description: page.description,
    ...(origin
      ? { alternates: { canonical: new URL(page.href, origin).toString() } }
      : {}),
    openGraph: {
      type: "website",
      siteName: "Cohespace",
      title: page.title + " | Cohespace",
      description: page.description,
      ...(origin ? { url: new URL(page.href, origin).toString() } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: page.title + " | Cohespace",
      description: page.description,
    },
  };
}
