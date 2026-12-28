"use client";

/**
 * next/image loader. Uploaded images (/media/...) are resized by our own media route at a URL that keeps the
 * file extension, so Cloudflare caches every size at the edge and a deploy never has to resize them again.
 * Files in /public (the logo SVGs, a small team photo) are served as they are: a custom loader turns off Next's optimizer.
 */
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (src.startsWith("/media/")) return `${src}?w=${width}`;
  void quality;
  return src.startsWith("/") ? `${src}?w=${width}` : src;
}
