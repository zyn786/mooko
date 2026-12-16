import { formatMoney } from "@/lib/money"
import { renderEmail, type EmailBlock } from "./layout"
import type { RenderedEmail } from "./types"

/**
 * V2 email templates (docs/v2/M2-mailer.md). Pure functions: names and numbers in, subject +
 * HTML + text out. Callers (Identity, Notification and Analytics handlers) resolve ids to names
 * before rendering, so event payloads stay ids and numbers only.
 */

// Read directly (not via config/env) so this module stays usable from scripts and tests.
const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL ?? "https://www.mooko.app").replace(/\/$/, "")

const timeFmt = (timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone })
const dayFmt = (timeZone: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone })

function render(subject: string, content: Parameters<typeof renderEmail>[0]): RenderedEmail {
  return { subject, ...renderEmail(content) }
}

/**
 * Sign-in email for Supabase Auth (Magic Link template; Supabase sends it over SMTP and fills in
 * the variables). Built by `pnpm email:auth-templates` into supabase/templates/magic_link.html.
 * The link uses the token hash, so it works in any browser; /auth/callback verifies it.
 */
export function authSignInEmail(): RenderedEmail {
  return render("Your Mooko sign-in code", {
    preheader: "Your one-time code to sign in to Mooko.",
    title: "Your sign-in code",
    blocks: [
      { kind: "text", text: "Enter this code on the Mooko sign-in page:" },
      { kind: "code", code: "{{ .Token }}" },
      { kind: "text", text: "Or sign in with one tap:" },
      { kind: "button", label: "Sign in to Mooko", href: "{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email" },
      { kind: "note", text: "The code and the button work once. No password needed." },
      { kind: "note", text: "Didn't ask for this? Ignore this email. Nobody can sign in without the code." },
    ],
    footer: "Sent because someone asked to sign in to Mooko with this email address.",
  })
}

/** owner.signed_up → the new owner. */
export function welcomeEmail(p: { ownerName: string | null; restaurantName: string }): RenderedEmail {
  const hello = p.ownerName ? `Welcome to Mooko, ${p.ownerName}` : "Welcome to Mooko"
  return render(`Welcome to Mooko, ${p.restaurantName} is set up`, {
    preheader: `${p.restaurantName} is on Mooko. Three steps to your first guest scan.`,
    title: hello,
    blocks: [
      { kind: "text", text: `${p.restaurantName} is set up. Three steps get your page in front of guests:` },
      {
        kind: "steps",
        steps: [
          "Add your logo, hours and Wi-Fi to your profile.",
          "Build your menu with photos and prices.",
          "Print your QR code and put it on every table.",
        ],
      },
      { kind: "button", label: "Open your dashboard", href: `${appUrl()}/dashboard` },
      { kind: "note", text: "Sign in any time with this email address. We send a one-time code, no password." },
    ],
    footer: `Sent because you created ${p.restaurantName} on Mooko.`,
  })
}

/** staff.pin_locked → the owner (staff alert). */
export function staffLockedEmail(p: {
  restaurantName: string
  staffName: string
  branchName: string
  deviceLabel: string
  lockedUntil: Date
  attempts: number
  /** The restaurant's time zone (restaurants.timezone). */
  timeZone: string
}): RenderedEmail {
  const until = timeFmt(p.timeZone).format(p.lockedUntil)
  return render(`${p.staffName} is locked out at ${p.restaurantName}`, {
    preheader: `${p.attempts} wrong PINs on ${p.deviceLabel}. PIN sign-in paused until ${until}.`,
    title: `${p.staffName} is locked out`,
    blocks: [
      {
        kind: "text",
        text: `Someone entered ${p.attempts} wrong PINs for ${p.staffName} on ${p.deviceLabel}. PIN sign-in for ${p.staffName} is paused until ${until}.`,
      },
      {
        kind: "rows",
        rows: [
          ["Staff member", p.staffName],
          ["Device", p.deviceLabel],
          ["Branch", p.branchName],
          ["Locked until", until],
        ],
      },
      {
        kind: "text",
        text: `If it wasn't ${p.staffName}, remove that device under Staff. Every session on it ends at once.`,
      },
      { kind: "button", label: "Open Staff", href: `${appUrl()}/dashboard/staff` },
    ],
    footer: `Sent to the owners of ${p.restaurantName}.`,
  })
}

export type DigestNumbers = {
  visits: number
  newCustomers: number
  returningCustomers: number
  /** Present only when the order engine is on. */
  ordersPaid?: number
  revenuePaid?: { minor: number; currency: string }
  /** Present only when the loyalty engine is on. */
  stampsEarned?: number
  rewardsRedeemed?: number
}

/** Change against last week, e.g. "+12% vs last week". Null when there is nothing to compare. */
export function weekChange(current: number, previous: number | undefined): string | null {
  if (previous === undefined) return null
  if (previous === 0) return current === 0 ? "Same as last week" : null
  const pct = Math.round(((current - previous) / previous) * 100)
  if (pct === 0) return "Same as last week"
  return `${pct > 0 ? "+" : ""}${pct}% vs last week`
}

/** analytics.weekly_digest_ready → the owner. Counts only, never customer details. */
export function weeklyDigestEmail(p: {
  restaurantName: string
  /** Monday of the reported week (local date at midnight UTC is fine). */
  weekStart: Date
  timeZone: string
  week: DigestNumbers
  previousWeek?: DigestNumbers
}): RenderedEmail {
  const day = dayFmt(p.timeZone)
  const weekEnd = new Date(p.weekStart.getTime() + 6 * 86_400_000)
  const range = `${day.format(p.weekStart)} – ${day.format(weekEnd)}`
  const n = (v: number) => v.toLocaleString("en-PK")
  const w = p.week
  const prev = p.previousWeek

  const stats: Extract<EmailBlock, { kind: "stats" }>["stats"] = [
    { label: "Visits", value: n(w.visits), change: weekChange(w.visits, prev?.visits) },
    { label: "New guests", value: n(w.newCustomers), change: weekChange(w.newCustomers, prev?.newCustomers) },
    {
      label: "Returning guests",
      value: n(w.returningCustomers),
      change: weekChange(w.returningCustomers, prev?.returningCustomers),
    },
  ]
  if (w.ordersPaid !== undefined) {
    stats.push({ label: "Paid orders", value: n(w.ordersPaid), change: weekChange(w.ordersPaid, prev?.ordersPaid) })
  }
  if (w.revenuePaid) {
    stats.push({
      label: "Revenue",
      value: formatMoney(w.revenuePaid.minor, w.revenuePaid.currency),
      change: weekChange(w.revenuePaid.minor, prev?.revenuePaid?.minor),
    })
  }
  if (w.stampsEarned !== undefined) {
    stats.push({ label: "Stamps earned", value: n(w.stampsEarned), change: weekChange(w.stampsEarned, prev?.stampsEarned) })
  }
  if (w.rewardsRedeemed !== undefined) {
    stats.push({
      label: "Rewards redeemed",
      value: n(w.rewardsRedeemed),
      change: weekChange(w.rewardsRedeemed, prev?.rewardsRedeemed),
    })
  }

  return render(`${p.restaurantName}: ${n(w.visits)} visits last week`, {
    preheader: `Your week at ${p.restaurantName}, ${range}.`,
    title: `Your week at ${p.restaurantName}`,
    blocks: [
      { kind: "note", text: range },
      { kind: "stats", stats },
      { kind: "button", label: "See full analytics", href: `${appUrl()}/dashboard/analytics` },
    ],
    footer: `Sent every Monday to the owners of ${p.restaurantName}.`,
  })
}

/**
 * One-tap unsubscribe for one broadcast message (its id is the token): the page a person opens,
 * the one-click URL mail apps POST to (RFC 8058) and the same path for the push action.
 */
export function unsubscribeLinks(messageId: string): { page: string; oneClick: string; oneClickPath: string } {
  const oneClickPath = `/api/unsubscribe/${messageId}`
  return { page: `${appUrl()}/u/${messageId}`, oneClick: `${appUrl()}${oneClickPath}`, oneClickPath }
}

/**
 * Broadcast (V2, M9) → a guest who asked this restaurant for offers by email. The owner's title
 * and message, a button to the restaurant's page and a one-tap unsubscribe link.
 */
export function broadcastEmail(p: {
  restaurantName: string
  title: string
  body: string
  /** Same-site path of the restaurant's page, e.g. /b/slug. */
  path: string
  /** Absolute unsubscribe page URL. */
  unsubscribeUrl: string
}): RenderedEmail {
  return render(`${p.restaurantName}: ${p.title}`, {
    preheader: p.body,
    title: p.title,
    blocks: [
      { kind: "text", text: p.body },
      { kind: "button", label: `Open ${p.restaurantName}`, href: `${appUrl()}${p.path}` },
    ],
    footer: `Sent because you asked ${p.restaurantName} for offers by email.`,
    unsubscribe: { label: `Stop offers from ${p.restaurantName}`, href: p.unsubscribeUrl },
  })
}