/**
 * Static Open Graph images: file names (in public/og/) and alt text.
 * Kept free of JSX so metadata code can import it without pulling in the renderer.
 */
export const OG_IMAGES = {
  register: {
    file: "mooko-register.png",
    alt: "Mooko registration preview: One tap. Everything connected. A phone shows a restaurant digital menu, with Digital Menu, Wi-Fi Access, Google Reviews and Guest Feedback.",
  },
  home: {
    file: "mooko-home.png",
    alt: "Mooko: One tap. Everything connected. Digital menu, Wi-Fi, Google reviews and guest feedback behind one QR code or NFC tap.",
  },
  pricing: {
    file: "mooko-pricing.png",
    alt: "Mooko pricing: simple plans in PKR with a 30-day free trial, no setup fee and cancel anytime.",
  },
  install: {
    file: "mooko-install.png",
    alt: "Install Mooko: add it to your iPhone or Android home screen, no app store needed.",
  },
  privacy: {
    file: "mooko-privacy.png",
    alt: "Mooko Privacy Policy: what Mooko collects, why, and how we protect it.",
  },
  terms: {
    file: "mooko-terms.png",
    alt: "Mooko Terms of Service: the rules for using Mooko.",
  },
  brand: {
    file: "mooko-brand.png",
    alt: "Mooko: your restaurant, one scan away. Digital menu, Wi-Fi and guest feedback behind one QR code or NFC tag.",
  },
} as const;

export type OgKey = keyof typeof OG_IMAGES;
