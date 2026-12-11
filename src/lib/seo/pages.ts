import type { Metadata } from "next";
import { buildPageMetadata } from "./metadata";

/**
 * Per-page SEO and link-preview metadata.
 * In each page file, replace the existing `export const metadata = {...}` with, for example:
 *
 *   export { registerMetadata as metadata } from "@/lib/seo/pages";
 */

export const homeMetadata: Metadata = buildPageMetadata({
  path: "/",
  title: "Mooko · One tap. Everything connected.",
  description:
    "One QR code or NFC tap opens your café's menu, Wi-Fi, directions, Google reviews and private guest feedback. No app download. 30-day free trial.",
  og: {
    title: "Mooko: One tap. Everything connected.",
    description: "Digital menu, Wi-Fi, Google reviews and private guest feedback behind one QR code or NFC tap.",
  },
  image: "home",
});

export const registerMetadata: Metadata = buildPageMetadata({
  path: "/register",
  title: "Get Your Restaurant on Mooko | Register Free",
  description:
    "Create your restaurant's digital experience with Mooko. Set up your digital menu, Wi-Fi access, location, Google Reviews and private guest feedback — all in one place.",
  og: {
    title: "Get Your Restaurant on Mooko",
    description: "One simple link for your digital menu, Wi-Fi, reviews and guest feedback.",
  },
  image: "register",
});

export const pricingMetadata: Metadata = buildPageMetadata({
  path: "/pricing",
  title: "Pricing · Mooko",
  description: "Mooko plans in PKR: Starter, Growth and Chain. 30-day free trial, no setup fee, cancel anytime.",
  og: {
    title: "Mooko Pricing: Simple Plans in PKR",
    description: "Starter, Growth and Chain. 30-day free trial, no setup fee, cancel anytime.",
  },
  image: "pricing",
});

export const installMetadata: Metadata = buildPageMetadata({
  path: "/install",
  title: "Install Mooko on your phone · Mooko",
  description: "Add Mooko to your phone's home screen on iPhone or Android. No app store needed.",
  og: {
    title: "Install Mooko on your phone",
    description: "Add Mooko to your home screen on iPhone or Android. No app store needed.",
  },
  image: "install",
});

export const privacyMetadata: Metadata = buildPageMetadata({
  path: "/privacy",
  title: "Privacy Policy · Mooko",
  description: "What Mooko collects, why, and how we protect it.",
  og: {
    title: "Mooko Privacy Policy",
    description: "What Mooko collects, why, and how we protect it.",
  },
  image: "privacy",
});

export const brandMetadata: Metadata = buildPageMetadata({
  path: "/b/mooko",
  title: "Mooko: your restaurant, one scan away",
  description:
    "Digital menu, Wi-Fi, opening hours and private guest feedback behind one QR code or NFC tag. Made for restaurants in Pakistan. 30-day free trial.",
  og: {
    title: "Mooko: your restaurant, one scan away",
    description: "Digital menu, Wi-Fi, opening hours and private guest feedback behind one QR code or NFC tag.",
  },
  image: "brand",
});

export const termsMetadata: Metadata = buildPageMetadata({
  path: "/terms",
  title: "Terms of Service · Mooko",
  description: "The rules for using Mooko.",
  og: {
    title: "Mooko Terms of Service",
    description: "The rules for using Mooko.",
  },
  image: "terms",
});
