import type { Metadata } from "next";
import { SITE_NAME, absoluteUrl, isIndexable } from "@/lib/site";
import { SHARE_H, SHARE_W, shareCardPath } from "@/lib/share-card";

// The tag on the share card of a page without its own photo, by the first part of its address.
const CARD_LABELS: Record<string, string> = {
  guides: "Country journey",
  cities: "City guide",
  compare: "City vs city",
  tools: "Relocation tool",
  countries: "Country guide",
};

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
  // Pages without their own photo get a branded 1200×630 card with their title, so Google Discover and
  // social sites still have a large image to show.
  const card = { url: shareCardPath(opts.socialTitle || opts.title, CARD_LABELS[opts.path.split("/")[1] ?? ""] ?? "Moving abroad"), width: SHARE_W, height: SHARE_H, alt: opts.socialTitle || opts.title };
  const img = opts.image ?? (opts.noindex ? null : card);
  const images = img ? [{ url: absoluteUrl(img.url), width: img.width, height: img.height, alt: img.alt }] : undefined;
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
