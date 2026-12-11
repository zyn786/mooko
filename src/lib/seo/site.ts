// One source for the canonical origin (also used by robots, sitemap and metadataBase).
import { SITE_URL } from "@/config/site";
export { SITE_URL };
export const SITE_NAME = "Mooko";
export const OG_LOCALE = "en_PK";

/** Bump when a static OG image changes so WhatsApp, Facebook and X fetch the new file instead of a cached one. */
export const OG_IMAGE_VERSION = "1";

export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

export function absoluteUrl(path: string) {
  return path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function ogImageUrl(file: string) {
  return `${SITE_URL}/og/${file}?v=${OG_IMAGE_VERSION}`;
}
