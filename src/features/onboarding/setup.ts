import type { DraftItem, DraftMenu } from "@/features/menu-import/schema"
import { DAYS, type DayKey, type OpeningHours } from "@/features/public-page/hours-core"
import { isValidSlug, slugify } from "@/features/restaurants/slug"

/** Pure rules behind the owner setup (/onboarding) and its checklist on the dashboard home. */

export const SETUP_STEPS = [
  { key: "welcome", label: "Welcome" },
  { key: "place", label: "Your place" },
  { key: "menu", label: "Menu" },
  { key: "wifi", label: "Wi-Fi, hours" },
  { key: "scan", label: "Test scan" },
  { key: "print", label: "Print" },
] as const
export type SetupStep = (typeof SETUP_STEPS)[number]["key"]

/** The step a ?step= value opens. Everything after "Your place" needs a café to save to. */
export function stepFrom(value: string | null, hasPlace: boolean): SetupStep {
  const step = SETUP_STEPS.find((s) => s.key === value)?.key ?? "welcome"
  return step === "welcome" || hasPlace ? step : "place"
}

/** Web addresses to try for a new café, best first. The owner can change it later in the profile. */
export function slugCandidates(name: string, city: string, random: string): string[] {
  const base = slugify(name).slice(0, 36).replace(/-+$/, "")
  const all = base.length ? [slugify(name), slugify(`${base} ${city}`), `${base}-${random}`] : []
  return [...new Set([...all, `cafe-${random}`])].filter(isValidSlug).slice(0, 3)
}

// --- Opening hours ---------------------------------------------------------------------------------

/** The same hours every open day, which is what the setup asks for. */
export type HoursPlan = { open: string; close: string; closed: DayKey[] }

export const HOURS_PRESETS = [
  { label: "8am – 11pm", open: "08:00", close: "23:00" },
  { label: "9am – 12am", open: "09:00", close: "00:00" },
  { label: "12pm – 1am", open: "12:00", close: "01:00" },
  // The schedule can't open and close at the same minute; 23:59 into 00:00 reads as open all day.
  { label: "24 hours", open: "00:00", close: "23:59" },
] as const

export function planToHours({ open, close, closed }: HoursPlan): OpeningHours {
  return Object.fromEntries(DAYS.map((d) => [d, closed.includes(d) ? [] : [[open, close]]])) as OpeningHours
}

/** Saved hours as a plan; null = none yet, "mixed" = set per day, which a plan would flatten. */
export function hoursToPlan(hours: OpeningHours): HoursPlan | "mixed" | null {
  if (DAYS.every((d) => hours[d] === undefined)) return null
  const first = DAYS.map((d) => hours[d]?.[0]).find(Boolean)
  if (!first) return "mixed"
  const same = DAYS.every((d) => {
    const day = hours[d]
    return day && (day.length === 0 || (day.length === 1 && day[0]![0] === first[0] && day[0]![1] === first[1]))
  })
  if (!same) return "mixed"
  return { open: first[0], close: first[1], closed: DAYS.filter((d) => hours[d]!.length === 0) }
}

// --- Table codes -----------------------------------------------------------------------------------

export const MAX_TABLES = 50

export const tableLabel = (n: number) => `Table ${n}`

/** "Table 4" and "table 04" are table 4; any other label isn't a numbered table. */
export function tableNumber(label: string): number | null {
  const n = Number(/^table\s+0*(\d{1,3})$/i.exec(label.trim())?.[1] ?? 0)
  return n > 0 ? n : null
}

/** How many tables can have a card: the ones with a code, plus the codes the plan has left. */
export function maxTables({ used, limit }: { used: number; limit: number | null }, existing: number[]): number {
  let room = limit === null ? MAX_TABLES : Math.max(0, limit - used)
  const have = new Set(existing)
  for (let n = 1; n <= MAX_TABLES; n++) {
    if (have.has(n)) continue
    if (room === 0) return n - 1
    room--
  }
  return MAX_TABLES
}

// --- Typed and sample menus --------------------------------------------------------------------------

export function blankDish(): DraftItem {
  return {
    id: crypto.randomUUID(),
    name: "",
    description: "",
    price: "",
    variants: [],
    tags: [],
    include: true,
    flags: [],
    note: null,
  }
}

const draft = (categories: [name: string, items: DraftItem[]][]): DraftMenu => ({
  currency: null,
  notes: [],
  categories: categories.map(([name, items]) => ({ id: crypto.randomUUID(), name, items })),
})

export const blankMenu = () => draft([["Menu", [blankDish(), blankDish(), blankDish()]]])

const SAMPLE: [string, [string, string][]][] = [
  ["Drinks", [["Cappuccino", "650"], ["Spanish Latte", "750"], ["Karak Chai", "280"]]],
  ["Food", [["Club Sandwich", "950"], ["Chocolate Brownie", "480"]]],
]

/** A menu to edit, never one that's already live: it's only added when the owner saves it. */
export const sampleMenu = () =>
  draft(SAMPLE.map(([name, dishes]) => [name, dishes.map(([dish, price]) => ({ ...blankDish(), name: dish, price }))]))

/** Without the rows nobody filled in. */
export function tidyDraft(menu: DraftMenu): DraftMenu {
  return {
    ...menu,
    categories: menu.categories
      .map((c) => ({ ...c, items: c.items.filter((i) => i.include && (i.name.trim() || i.price.trim() || i.variants.length)) }))
      .filter((c) => c.items.length > 0),
  }
}

// --- Checklist ---------------------------------------------------------------------------------------

export type SetupFacts = {
  city: string | null
  hasLogo: boolean
  dishes: number
  hasWifi: boolean
  hasHours: boolean
  /** Active printed codes and how often they've been scanned. */
  qrCodes: number
  scans: number
  published: boolean
  hasReviewLink: boolean
  /** People on the team, the owner included. */
  team: number
  /** Only owners invite people. */
  canInvite: boolean
  /** Whether a stamp card is on; null while the feature is off. */
  loyalty: boolean | null
}

export type SetupItemKey = "place" | "menu" | "wifi" | "scan" | "print" | "publish" | "reviews" | "team" | "loyalty"
export type SetupItem = { key: SetupItemKey; title: string; hint: string; done: boolean; href: string | null }

/** Cards on tables get scanned; an owner's own test is a scan or two. */
const IN_USE_SCANS = 5

/** The first five get the café ready for guests; the rest help it grow. */
export const CORE_ITEMS: SetupItemKey[] = ["place", "menu", "wifi", "scan", "print", "publish"]

const stepHref = (step: SetupStep) => `/onboarding?step=${step}&from=home`

/** Ticks come from what is saved, so finishing something anywhere in the dashboard counts. */
export function setupItems(f: SetupFacts): SetupItem[] {
  const items: (SetupItem | null)[] = [
    {
      key: "place",
      title: "Café details",
      hint: f.hasLogo ? (f.city ? "Name, city and logo" : "Add your city") : f.city ? "Add your logo" : "Add your city and logo",
      done: Boolean(f.city) && f.hasLogo,
      href: stepHref("place"),
    },
    { key: "menu", title: "Add your menu", hint: "Guests look here first", done: f.dishes > 0, href: stepHref("menu") },
    {
      key: "wifi",
      title: "Wi-Fi and hours",
      hint: f.hasWifi === f.hasHours ? "Save staff repeating it" : f.hasWifi ? "Add your hours" : "Add your Wi-Fi",
      done: f.hasWifi && f.hasHours,
      href: stepHref("wifi"),
    },
    { key: "scan", title: "Test your QR", hint: "See your live page", done: f.scans > 0, href: stepHref("scan") },
    {
      key: "print",
      title: "Print table cards",
      hint: "One for each table",
      done: f.qrCodes > 1 || (f.qrCodes === 1 && f.scans >= IN_USE_SCANS),
      href: stepHref("print"),
    },
    f.published
      ? null
      : { key: "publish", title: "Publish your page", hint: "Guests can't see it yet", done: false, href: "/dashboard/profile" },
    { key: "reviews", title: "Get Google reviews", hint: "Add your review link", done: f.hasReviewLink, href: null },
    f.canInvite
      ? { key: "team", title: "Invite your staff", hint: "They mark dishes sold out", done: f.team > 1, href: "/dashboard/staff" }
      : null,
    f.loyalty === null
      ? null
      : { key: "loyalty", title: "Turn on loyalty", hint: "Bring guests back", done: f.loyalty, href: f.loyalty ? "/dashboard/loyalty" : null },
  ]
  return items.filter((i) => i !== null)
}
