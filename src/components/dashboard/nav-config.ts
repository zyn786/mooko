import type { MemberRole } from "@/features/restaurants/queries"

export type NavIcon = "overview" | "profile" | "branches" | "menu" | "team" | "qr" | "feedback" | "analytics" | "loyalty" | "orders" | "broadcasts" | "settings"

export type NavItem = {
  href: string
  label: string
  icon: NavIcon
  roles: MemberRole[]
  /** Key into the badge counts passed to NavLinks. */
  badge?: "feedback"
  /** Other path prefixes that count as this section (e.g. pages hosted under Settings). */
  also?: string[]
  /** Shown only while this V2 feature is on. */
  v2?: "loyalty" | "orders" | "broadcasts"
  /** Hidden while this V2 feature is on (its page moved there). */
  hiddenWith?: "loyalty"
}
export type NavGroup = { label: string; items: NavItem[] }

const STAFF_UP: MemberRole[] = ["owner", "manager"]
/** D19: staff see the menu (availability only) and feedback (read-only). */
const ALL_ROLES: MemberRole[] = ["owner", "manager", "staff"]

/**
 * Main navigation (owner decision 2026-12-04: Analytics stays a top-level page). UX audit Step 8
 * (2026-12-18): Team left the sidebar for Settings; Profile and Team count as Settings.
 * Loyalty (V2) appears only while V2_LOYALTY is on, Orders (V2) while V2_ORDERS is on, Broadcasts
 * (V2) while V2_BROADCASTS is on and loyalty is off (Step 13: otherwise Loyalty → Messages).
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "",
    items: [
      { href: "/dashboard", label: "Home", icon: "overview", roles: STAFF_UP },
      { href: "/dashboard/menu", label: "Menu", icon: "menu", roles: ALL_ROLES },
      { href: "/dashboard/qr", label: "QR & NFC", icon: "qr", roles: STAFF_UP },
      { href: "/dashboard/feedback", label: "Feedback", icon: "feedback", roles: ALL_ROLES, badge: "feedback" },
      { href: "/dashboard/orders", label: "Orders", icon: "orders", roles: STAFF_UP, v2: "orders" },
      { href: "/dashboard/analytics", label: "Analytics", icon: "analytics", roles: STAFF_UP },
      { href: "/dashboard/loyalty", label: "Loyalty", icon: "loyalty", roles: STAFF_UP, v2: "loyalty" },
      {
        href: "/dashboard/broadcasts",
        label: "Broadcasts",
        icon: "broadcasts",
        roles: STAFF_UP,
        v2: "broadcasts",
        // UX audit Step 13: with loyalty on, broadcasts live on Loyalty → Messages.
        hiddenWith: "loyalty",
      },
      {
        href: "/dashboard/settings",
        label: "Settings",
        icon: "settings",
        roles: STAFF_UP,
        also: ["/dashboard/profile", "/dashboard/staff"],
      },
    ],
  },
]

/** True when `pathname` belongs to this nav item (its own section or one it hosts). */
export function isNavActive(item: Pick<NavItem, "href" | "also">, pathname: string): boolean {
  const own =
    item.href === "/dashboard" ? pathname === "/dashboard" : pathname === item.href || pathname.startsWith(`${item.href}/`)
  return own || (item.also ?? []).some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

export function navForRole(role: MemberRole | null, v2: { loyalty?: boolean; orders?: boolean; broadcasts?: boolean } = {}): NavGroup[] {
  if (!role) return []
  return NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter(
      (i) => i.roles.includes(role) && (!i.v2 || v2[i.v2] === true) && (!i.hiddenWith || v2[i.hiddenWith] !== true),
    ),
  })).filter((g) => g.items.length > 0)
}
