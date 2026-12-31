/** Every number shown in analytics, with the plain-language definition owners see. */
export const METRICS = {
  visitors: {
    label: "Visitors",
    definition:
      "Estimated number of phones and computers that opened your page, menu or a QR/NFC link each day. Guests with the same phone model on one Wi-Fi may count as one. A guest who comes back on another day counts again.",
  },
  scans: { label: "QR & NFC scans", definition: "Times a Mooko QR code or NFC tag was opened." },
  profile_view: { label: "Page views", definition: "Times your restaurant page was opened." },
  menu_view: { label: "Menu views", definition: "Times your digital menu was opened." },
  wifi_reveal: { label: "Wi-Fi shown", definition: "Times a guest tapped Wi-Fi and saw the password." },
  review_click: {
    label: "Google review taps",
    definition: "Taps on your Google review button (we can't see whether a review was posted).",
  },
  directions_click: { label: "Directions taps", definition: "Taps on Directions or your address." },
  contact_click: { label: "Contact taps", definition: "Taps on Call, WhatsApp, Website or email." },
  social_click: { label: "Social taps", definition: "Taps on your social media links." },
  feedback: { label: "Feedback received", definition: "Private feedback forms submitted by guests." },
  rating: { label: "Average rating", definition: "Average overall star rating of feedback in this period (1–5)." },
} as const

export type EventMetric =
  "profile_view" | "menu_view" | "wifi_reveal" | "review_click" | "directions_click" | "contact_click" | "social_click"

export const EVENT_METRICS: EventMetric[] = [
  "profile_view",
  "menu_view",
  "wifi_reveal",
  "review_click",
  "directions_click",
  "contact_click",
  "social_click",
]
