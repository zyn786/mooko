import type { MemberRole } from "@/features/restaurants/queries"

export type NavIcon = "overview" | "profile" | "branches" | "menu" | "team" | "qr" | "feedback" | "analytics" | "settings"

export type NavItem = {
  href: string
  label: string
  icon: NavIcon
  roles: MemberRole[]
  /** Key into the badge counts passed to NavLinks. */
  badge?: "feedback"
  /** Other path prefixes that count as this section (e.g. pages hosted under Settings). */
  also?: string[]
}
export type NavGroup = { label: string; items: NavItem[] }

const STAFF_UP: MemberRole[] = ["owner", "manager"]
/** D19: staff see the menu (availability only) and feedback (read-only). */
const ALL_ROLES: MemberRole[] = ["owner", "manager", "staff"]

/**
 * Main navigation: 5 items (decision 2026-12-04). Profile, branches and team live under
 * Settings (their URLs are unchanged); analytics folds into the Home overview.
 * (Loyalty, rewards, customers and the terminal are V2.)
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "",
    items: [
      { href: "/dashboard", label: "Home", icon: "overview", roles: STAFF_UP },
      { href: "/dashboard/menu", label: "Menu", icon: "menu", roles: ALL_ROLES },
      { href: "/dashboard/qr", label: "QR & NFC", icon: "qr", roles: STAFF_UP },
      { href: "/dashboard/feedback", label: "Feedback", icon: "feedback", roles: ALL_ROLES, badge: "feedback" },
      {
        href: "/dashboard/settings",
        label: "Settings",
        icon: "settings",
        roles: STAFF_UP,
        also: ["/dashboard/profile", "/dashboard/branches", "/dashboard/staff", "/dashboard/analytics"],
      },
    ],
  },
]

/** True when `pathname` belongs to this nav item (its own section or one it hosts). */
export function isNavActive(item: Pick<NavItem, "href" | "also">, pathname: string): boolean {
  if (item.href === "/dashboard") return pathname === "/dashboard"
  return [item.href, ...(item.also ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

export function navForRole(role: MemberRole | null): NavGroup[] {
  if (!role) return []
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(role)) })).filter((g) => g.items.length > 0)
}
