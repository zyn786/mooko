import type { Metadata } from "next";
import { OG_LOCALE, SITE_NAME, absoluteUrl } from "./site";

/**
 * Metadata for a restaurant's public page (/b/[slug]).
 *
 * No `images` here on purpose: app/b/[slug]/opengraph-image.tsx generates the preview
 * (restaurant name on the card) and Next.js adds og:image / og:image:width / height / type / alt.
 */
export function buildRestaurantMetadata({
  slug,
  name,
  description,
}: {
  slug: string;
  name: string;
  description?: string | null;
}): Metadata {
  const url = absoluteUrl(`/b/${encodeURIComponent(slug)}`);
  const text = description?.trim() || `Menu, Wi-Fi, directions and reviews for ${name}.`;

  return {
    title: { absolute: `${name} · Mooko` },
    description: text,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      locale: OG_LOCALE,
      title: name,
      description: text,
    },
    twitter: {
      card: "summary_large_image",
      title: name,
      description: text,
    },
  };
}
