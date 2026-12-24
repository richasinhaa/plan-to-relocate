/** Public URL of a guide's pin image. */
export const pinPath = (pillarSlug: string, slug: string) => `/pin/${pillarSlug}/${slug}.png`;

/** Pinterest's "save" link: Pinterest takes the pin title from the page, the description from here. */
export function pinterestSaveUrl(pageUrl: string, imageUrl: string, description: string) {
  return `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(pageUrl)}&media=${encodeURIComponent(imageUrl)}&description=${encodeURIComponent(description)}`;
}
