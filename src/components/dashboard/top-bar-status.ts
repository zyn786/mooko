import type { BillingData } from "@/features/subscriptions/queries"
import type { RestaurantRow } from "@/features/restaurants/queries"

/** What the desktop top bar says, from real data only: the page's state, then the one thing to do next. */
export type TopBarNote = {
  tone: "live" | "warn" | "danger" | "info" | "neutral"
  label: string
  href?: string
  /** Opens in a new tab (the guest page). */
  external?: boolean
}

const DAY_MS = 86_400_000

type Restaurant = Pick<
  RestaurantRow,
  | "slug"
  | "status"
  | "is_published"
  | "logo_url"
  | "cover_url"
  | "description"
  | "phone"
  | "email"
  | "address"
  | "google_review_url"
>

/** Page status: same rule guests hit (approved, published, and an active trial or plan). */
export function pageNote(r: Restaurant, entitled: boolean, canManage: boolean): TopBarNote {
  if (r.status === "suspended") return { tone: "danger", label: "Page offline: suspended by Mooko" }
  if (r.status === "archived") return { tone: "neutral", label: "Restaurant archived" }
  if (r.status === "pending") return { tone: "warn", label: "Waiting for Mooko approval" }
  if (!entitled) {
    return { tone: "danger", label: "Page offline: plan ended", href: canManage ? "/dashboard/settings/billing" : undefined }
  }
  if (!r.is_published) return { tone: "warn", label: "Page not published", href: canManage ? "/dashboard/profile" : undefined }
  return { tone: "live", label: "Page live", href: `/b/${r.slug}`, external: true }
}

/** The single most useful next thing: payment review, trial days left, else the next setup step. */
export function nextNote(r: Restaurant, billing: BillingData | null, canManage: boolean): TopBarNote | null {
  if (billing) {
    if (billing.payments.some((p) => p.status === "pending" || p.status === "under_review")) {
      return { tone: "info", label: "Payment under review", href: "/dashboard/settings/billing" }
    }
    const s = billing.subscription
    if (s?.status === "trialing" && s.trialEndsAt) {
      const days = Math.ceil((new Date(s.trialEndsAt).getTime() - billing.now) / DAY_MS)
      if (days > 0) {
        return {
          tone: days <= 3 ? "warn" : "info",
          label: `Free trial: ${days} ${days === 1 ? "day" : "days"} left`,
          href: "/dashboard/settings/billing",
        }
      }
    }
  }
  if (!canManage) return null
  const steps: [boolean, string, string][] = [
    [Boolean(r.logo_url), "Upload your logo", "/dashboard/profile"],
    [Boolean(r.cover_url), "Add a cover photo", "/dashboard/profile"],
    [Boolean(r.description), "Write a short description", "/dashboard/profile"],
    [Boolean(r.phone || r.email), "Add contact details", "/dashboard/profile"],
    [Boolean(r.address), "Add your address", "/dashboard/profile"],
    [Boolean(r.google_review_url), "Add your Google review link", "/dashboard/profile"],
  ]
  const next = steps.find(([done]) => !done)
  return next ? { tone: "neutral", label: `Next: ${next[1]}`, href: next[2] } : null
}
