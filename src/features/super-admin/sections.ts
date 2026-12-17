/**
 * Super Admin sections (UX audit Step 15): five sidebar entries, each a group of pages shown as
 * tabs. Addresses are unchanged, so old links and bookmarks keep working. Plain module (no
 * "use client"): server pages read the titles, the client tabs read the lists.
 */
export type AdminSectionKey = "overview" | "billing" | "platform" | "security"

export type AdminTab = {
  href: string
  label: string
  /** Shown only while V2_EVENTS is on. */
  v2Events?: boolean
}

export const ADMIN_SECTIONS: Record<AdminSectionKey, { title: string; description: string; tabs: AdminTab[] }> = {
  overview: {
    title: "Overview",
    description: "What needs attention, and messages from the website contact form.",
    tabs: [
      { href: "/super-admin", label: "Overview" },
      { href: "/super-admin/inbox", label: "Inbox" },
    ],
  },
  billing: {
    title: "Billing",
    description: "Owners' manual payments, the accounts they pay into, every plan and trial, and the plans for sale.",
    tabs: [
      { href: "/super-admin/payments", label: "Payments" },
      { href: "/super-admin/payment-settings", label: "Payment methods" },
      { href: "/super-admin/subscriptions", label: "Subscriptions" },
      { href: "/super-admin/plans", label: "Plans" },
    ],
  },
  platform: {
    title: "Platform settings",
    description: "Mooko's own page and the business categories owners choose from.",
    tabs: [
      { href: "/super-admin/brand-page", label: "Mooko page" },
      { href: "/super-admin/categories", label: "Categories" },
    ],
  },
  security: {
    title: "Security",
    description: "Who can sign in here, what they did, and background deliveries.",
    tabs: [
      { href: "/super-admin/users", label: "Admins" },
      { href: "/super-admin/audit-logs", label: "Audit log" },
      { href: "/super-admin/events", label: "Event deliveries", v2Events: true },
    ],
  },
}

/** True when `pathname` is this tab's page (the overview only matches itself). */
export const isAdminTabActive = (pathname: string, href: string) =>
  href === "/super-admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)
