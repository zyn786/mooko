import type { Metadata } from "next";
import { OG_IMAGES, type OgKey } from "../og/registry";
import { OG_IMAGE_SIZE, OG_LOCALE, SITE_NAME, absoluteUrl, ogImageUrl } from "./site";

export type PageSeo = {
  /** Route path, e.g. "/register" */
  path: string;
  /** Used verbatim as <title> (bypasses the root title template, so nothing is appended twice) */
  title: string;
  description: string;
  /** Shorter copy shown in link previews (WhatsApp, Facebook, X, LinkedIn) */
  og: { title: string; description: string };
  image: OgKey;
};

/**
 * Complete metadata for one page.
 *
 * Next.js replaces (does not deep-merge) `openGraph` and `twitter` from the root layout,
 * so every field the root sets (site name, locale, type) is repeated here on purpose.
 */
export function buildPageMetadata(seo: PageSeo): Metadata {
  const url = absoluteUrl(seo.path);
  const image = OG_IMAGES[seo.image];
  const imageUrl = ogImageUrl(image.file);

  return {
    title: { absolute: seo.title },
    description: seo.description,
    // Home renders its own <link rel="canonical"> (src/app/page.tsx): Next would strip the root
    // trailing slash from alternates.canonical and emit the bare origin.
    ...(seo.path === "/" ? {} : { alternates: { canonical: url } }),
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      locale: OG_LOCALE,
      title: seo.og.title,
      description: seo.og.description,
      images: [{ url: imageUrl, ...OG_IMAGE_SIZE, alt: image.alt, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.og.title,
      description: seo.og.description,
      images: [{ url: imageUrl, ...OG_IMAGE_SIZE, alt: image.alt }],
    },
  };
}
