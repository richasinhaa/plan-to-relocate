import type { Metadata } from "next";
import { SITE_NAME, absoluteUrl, isIndexable } from "@/lib/site";

export function pageMetadata(opts: {
  title: string;
  /** Title for social cards and Pinterest when it should differ from the search title. */
  socialTitle?: string | null;
  description?: string | null;
  path: string;
  noindex?: boolean;
  type?: "website" | "article";
  publishedTime?: Date | null;
  modifiedTime?: Date | null;
  image?: { url: string; width: number; height: number; alt: string } | null;
}): Metadata {
  const images = opts.image ? [{ url: absoluteUrl(opts.image.url), width: opts.image.width, height: opts.image.height, alt: opts.image.alt }] : undefined;
  const index = isIndexable() && !opts.noindex;
  const url = absoluteUrl(opts.path);
  // The layout adds " | PlanToRelocate". Drop it when the full title would be cut off in search results (over 60 characters).
  const withBrand = `${opts.title} | ${SITE_NAME}`;
  return {
    title: withBrand.length <= 60 ? opts.title : { absolute: opts.title },
    description: opts.description ?? undefined,
    alternates: { canonical: url },
    // max-image-preview:large lets Google show our photos big in Discover and search (otherwise only a thumbnail).
    robots: index
      ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 }
      : { index: false, follow: !opts.noindex },
    openGraph: {
      title: opts.socialTitle || opts.title,
      description: opts.description ?? undefined,
      url,
      siteName: SITE_NAME,
      type: opts.type ?? "website",
      locale: "en_US",
      ...(opts.publishedTime ? { publishedTime: opts.publishedTime.toISOString() } : {}),
      ...(opts.modifiedTime ? { modifiedTime: opts.modifiedTime.toISOString() } : {}),
      ...(images ? { images } : {}),
    },
    twitter: { card: "summary_large_image", title: opts.socialTitle || opts.title, description: opts.description ?? undefined, ...(images ? { images: images.map((i) => i.url) } : {}) },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}
