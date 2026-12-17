import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronRightIcon, CreditCardIcon, StoreIcon, UserIcon, UsersIcon, type LucideIcon } from "lucide-react"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { InstallCard } from "@/components/pwa/install-card"
import type { MemberRole } from "@/features/restaurants/queries"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { isIdentityEnabled } from "@/lib/engines/identity"
import { SettingsHubSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Settings" }

type Entry = {
  href: string
  label: string
  hint: string
  icon: LucideIcon
  roles?: MemberRole[]
  /** Label and hint while V2 identity is on. */
  identity?: { label: string; hint: string }
}

/**
 * Four entries (UX audit Step 8, 2026-12-18). Branches → Profile Locations; time zone → Profile
 * Hours; Security, Privacy and the weekly email → Account; currency → Plan & billing; guest
 * messages → Loyalty. Old addresses 308 (next.config.ts).
 */
const GROUPS: { label: string; entries: Entry[] }[] = [
  {
    label: "Restaurant",
    entries: [
      {
        href: "/dashboard/profile",
        label: "Restaurant profile",
        hint: "Details, socials, hours, Wi-Fi, locations, page sections",
        icon: StoreIcon,
      },
      {
        href: "/dashboard/staff",
        label: "Team",
        hint: "Invite people and choose what they can do",
        icon: UsersIcon,
        // Step 12: Devices merged in.
        identity: { label: "Team & devices", hint: "People, counter PINs and counter devices" },
      },
      {
        href: "/dashboard/settings/billing",
        label: "Plan & billing",
        hint: "Plan, payments, currency",
        icon: CreditCardIcon,
        roles: ["owner"],
      },
    ],
  },
  {
    label: "You",
    entries: [
      { href: "/dashboard/settings/account", label: "Account", hint: "Your details, emails, sign-in and data", icon: UserIcon },
    ],
  },
]

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <Suspense fallback={<SettingsHubSkeleton />}>
        <Hub />
      </Suspense>
    </>
  )
}

async function Hub() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />
  const role = access.active.role
  const identity = isIdentityEnabled()

  return (
    <div className="max-w-2xl space-y-8">
      {/* Hides itself when installed or dismissed. */}
      <InstallCard />
      {GROUPS.map((group) => (
        <section key={group.label} aria-labelledby={`settings-${group.label}`}>
          <h2 id={`settings-${group.label}`} className="mb-2 px-1 text-[0.8125rem] font-semibold text-muted-foreground sm:text-sm">
            {group.label}
          </h2>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
            {group.entries
              .filter((e) => !e.roles || e.roles.includes(role))
              .map((e) => ({ ...e, ...(identity && e.identity ? e.identity : {}) }))
              .map(({ href, label, hint, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className="pressable flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-muted/50">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-lime text-brand-black">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{label}</span>
                      <span className="block text-sm text-muted-foreground">{hint}</span>
                    </span>
                    <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
