import type { MemberRole } from "@/features/restaurants/queries"

export type NavIcon = "overview" | "profile" | "branches" | "team"

export type NavItem = { href: string; label: string; icon: NavIcon; roles: MemberRole[] }
export type NavGroup = { label: string; items: NavItem[] }

/**
 * Only pages that exist are listed — new sections are added as their phase ships.
 * (Loyalty, rewards, customers and the terminal are V2.)
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: "overview", roles: ["owner", "manager"] }],
  },
  {
    label: "Business",
    items: [
      { href: "/dashboard/profile", label: "Restaurant profile", icon: "profile", roles: ["owner", "manager"] },
      { href: "/dashboard/branches", label: "Branches", icon: "branches", roles: ["owner", "manager"] },
    ],
  },
  {
    label: "Operations",
    items: [{ href: "/dashboard/staff", label: "Team", icon: "team", roles: ["owner", "manager"] }],
  },
]

export function navForRole(role: MemberRole | null): NavGroup[] {
  if (!role) return []
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(role)) })).filter(
    (g) => g.items.length > 0,
  )
}
