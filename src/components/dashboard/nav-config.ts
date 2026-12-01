import type { MemberRole } from "@/features/restaurants/queries"

export type NavIcon =
  | "overview"
  | "profile"
  | "branches"
  | "menu"
  | "team"
  | "qr"
  | "feedback"
  | "analytics"
  | "settings"

export type NavItem = {
  href: string
  label: string
  icon: NavIcon
  roles: MemberRole[]
  /** Key into the badge counts passed to NavLinks. */
  badge?: "feedback"
}
export type NavGroup = { label: string; items: NavItem[] }

const STAFF_UP: MemberRole[] = ["owner", "manager"]
/** D19: staff see the menu (availability only) and feedback (read-only). */
const ALL_ROLES: MemberRole[] = ["owner", "manager", "staff"]

/**
 * Only pages that exist are listed — new sections are added as their phase ships.
 * (Loyalty, rewards, customers and the terminal are V2.)
 */
export const NAV_GROUPS: NavGroup[] = [
  { label: "Overview", items: [{ href: "/dashboard", label: "Dashboard", icon: "overview", roles: STAFF_UP }] },
  {
    label: "Business",
    items: [
      { href: "/dashboard/profile", label: "Restaurant profile", icon: "profile", roles: STAFF_UP },
      { href: "/dashboard/branches", label: "Branches", icon: "branches", roles: STAFF_UP },
      { href: "/dashboard/menu", label: "Digital menu", icon: "menu", roles: ALL_ROLES },
    ],
  },
  {
    label: "Guests",
    items: [{ href: "/dashboard/feedback", label: "Feedback", icon: "feedback", roles: ALL_ROLES, badge: "feedback" }],
  },
  {
    label: "Operations",
    items: [
      { href: "/dashboard/staff", label: "Team", icon: "team", roles: STAFF_UP },
      { href: "/dashboard/qr", label: "QR & NFC", icon: "qr", roles: STAFF_UP },
    ],
  },
  { label: "Insights", items: [{ href: "/dashboard/analytics", label: "Analytics", icon: "analytics", roles: STAFF_UP }] },
  { label: "Settings", items: [{ href: "/dashboard/settings", label: "Settings", icon: "settings", roles: STAFF_UP }] },
]

export function navForRole(role: MemberRole | null): NavGroup[] {
  if (!role) return []
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(role)) })).filter(
    (g) => g.items.length > 0,
  )
}
