import type { ReactElement } from "react";
import { LegalCard, PhoneCard, TrialCard } from "./cards";
import type { OgKey } from "./registry";

const FEATURES = [
  { icon: "menu", label: "Digital Menu" },
  { icon: "wifi", label: "Wi-Fi Access" },
  { icon: "star", label: "Google Reviews" },
  { icon: "message", label: "Guest Feedback" },
] as const;

/** Layout for every static image. Copy changes here, then run `pnpm og:build` and bump OG_IMAGE_VERSION in src/lib/seo/site.ts. */
export const OG_RENDERERS: Record<OgKey, () => ReactElement> = {
  register: () => (
    <PhoneCard
      lines={["One tap.", "Everything connected."]}
      size={58}
      support="Everything your guests need, all in one place."
      chips={[...FEATURES]}
      screen="menu"
    />
  ),
  home: () => (
    <PhoneCard
      lines={["One tap.", "Everything connected."]}
      size={58}
      support={["Menu, Wi-Fi, reviews and feedback", "behind one QR code."]}
      chips={[...FEATURES]}
      screen="hub"
    />
  ),
  pricing: () => (
    <TrialCard
      lines={["Simple plans.", "No surprises."]}
      support="Starter, Growth and Chain, priced in PKR."
      chips={[{ label: "Starter" }, { label: "Growth" }, { label: "Chain" }]}
    />
  ),
  install: () => (
    <PhoneCard
      lines={["Install Mooko", "in seconds."]}
      support={["Add it to your home screen.", "No app store needed."]}
      chips={[
        { icon: "phone", label: "iPhone" },
        { icon: "phone", label: "Android" },
        { icon: "monitor", label: "Computer" },
      ]}
      screen="home"
    />
  ),
  privacy: () => (
    <LegalCard
      title={["Privacy", "Policy"]}
      support={["What Mooko collects, why,", "and how we protect it."]}
      icon="shield"
    />
  ),
  terms: () => (
    <LegalCard title={["Terms of", "Service"]} support="The rules for using Mooko." icon="file" />
  ),
  // /b/mooko: Mooko's own page, so the phone shows Mooko itself.
  brand: () => (
    <PhoneCard
      lines={["Your restaurant,", "one scan away."]}
      size={62}
      support={["Menu, Wi-Fi, hours and feedback", "behind one QR code or NFC tag."]}
      chips={[
        { icon: "menu", label: "Digital Menu" },
        { icon: "wifi", label: "Wi-Fi" },
        { icon: "message", label: "Guest Feedback" },
      ]}
      screen="hub"
      restaurant={{ name: "Mooko", initial: "M" }}
    />
  ),
};
