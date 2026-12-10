/**
 * Product updates shown in the Updates panel (UpdatesSheet, /#updates) (newest first). Plain data: add an entry when something
 * guests or owners can see ships. Only describe what is live; no plans or promises.
 */
export type Update = {
  slug: string
  /** ISO date (YYYY-MM-DD). */
  date: string
  tag: "Website" | "Guest page" | "Dashboard" | "Billing"
  title: string
  summary: string
  body: string[]
}

export const UPDATES: Update[] = [
  {
    slug: "new-website",
    date: "2026-12-10",
    tag: "Website",
    title: "A new mooko.app",
    summary: "A clearer home page that shows the guest page, the dashboard and pricing in one place.",
    body: [
      "The home page now walks through what a guest sees after a tap: the menu, Wi-Fi, directions, opening hours and private feedback.",
      "Pricing is shown in PKR straight from our plans, and every plan still starts with a 30-day free trial.",
    ],
  },
  {
    slug: "smoother-sheets",
    date: "2026-12-08",
    tag: "Guest page",
    title: "Swipe down to close",
    summary: "Wi-Fi, directions and feedback sheets on the guest page now close with a swipe.",
    body: [
      "Bottom sheets on the guest page follow your finger and close when you swipe them down, like native apps.",
      "Motion is reduced automatically when a phone asks for less motion.",
    ],
  },
  {
    slug: "trial-and-billing",
    date: "2026-12-03",
    tag: "Billing",
    title: "Free trial and PKR billing",
    summary: "New restaurants get 30 days free, then pay by bank transfer or mobile wallet.",
    body: [
      "Every new restaurant page goes live with a 30-day free trial. No credit card is needed.",
      "To continue, choose a plan in Billing, pay by bank transfer or mobile wallet and upload the receipt. We verify it, usually within one working day.",
    ],
  },
]

export function formatUpdateDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  )
}
