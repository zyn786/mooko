import type { Metadata } from "next"
import { AdminSectionHeader } from "@/features/super-admin/components/section-header"
import { Suspense } from "react"
import { ShieldAlertIcon, ShieldCheckIcon } from "lucide-react"
import { cn } from "cn"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { GrantAdminForm, RevokeAdminButton } from "@/features/super-admin/components/admin-users"
import { getAdminGate } from "@/features/super-admin/guard"
import { listPlatformAdmins } from "@/features/super-admin/queries"
import { AdminUsersSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Admins" }

const TZ = "Asia/Karachi"
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ })
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
})

function initials(name: string | null, email: string | null) {
  const source = (name ?? email ?? "?").trim()
  const parts = name ? source.split(/\s+/) : [source]
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2)).toUpperCase()
}

function lastSeen(at: string | null) {
  if (!at) return "Never signed in"
  const mins = Math.round((Date.now() - new Date(at).getTime()) / 60_000)
  if (mins < 2) return "Signed in just now"
  if (mins < 60) return `Signed in ${mins} min ago`
  if (mins < 24 * 60) return `Signed in ${Math.round(mins / 60)} h ago`
  return `Last sign-in ${dateTimeFmt.format(new Date(at))}`
}

export default function AdminsPage() {
  return (
    <Suspense fallback={<AdminUsersSkeleton />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const admins = await listPlatformAdmins()
  const missing = admins.filter((a) => a.hasAuthenticator === false)

  return (
    <>
      <AdminSectionHeader
        section="security"
        description="Admins can see and change every restaurant, so each one must sign in with an authenticator app."
      />

      <div
        role="status"
        className={cn(
          "mb-6 flex items-start gap-3 rounded-2xl p-4 text-sm ring-1",
          missing.length ? "bg-amber-50 text-amber-950 ring-amber-200" : "bg-white ring-black/[0.06]",
        )}
      >
        {missing.length ? (
          <ShieldAlertIcon className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden />
        ) : (
          <ShieldCheckIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
        )}
        <p>
          <span className="font-semibold">
            {admins.length} {admins.length === 1 ? "admin" : "admins"}
          </span>
          {missing.length
            ? ` · ${missing.length} without an authenticator yet. They can't open the admin area until they set one up.`
            : " · everyone has an authenticator set up."}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <ul className="divide-y overflow-hidden rounded-2xl bg-white border">
          {admins.map((a) => {
            const you = a.userId === gate.user.id
            return (
              <li key={a.userId} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-black font-heading text-sm font-bold text-brand-lime"
                >
                  {initials(a.name, a.email)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <span className="min-w-0 break-all">{a.name ?? a.email ?? "Unknown"}</span>
                    {you ? <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">You</span> : null}
                  </p>
                  {a.name && a.email ? <p className="truncate text-sm text-muted-foreground">{a.email}</p> : null}
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {a.hasAuthenticator === null ? null : a.hasAuthenticator ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime px-2 py-0.5 font-semibold text-brand-black">
                        <ShieldCheckIcon className="size-3" aria-hidden /> Authenticator on
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                        <ShieldAlertIcon className="size-3" aria-hidden /> No authenticator yet
                      </span>
                    )}
                    <span>{lastSeen(a.lastSignInAt)}</span>
                    <span>Admin since {dateFmt.format(new Date(a.since))}</span>
                  </p>
                </div>
                {!you && admins.length > 1 ? <RevokeAdminButton userId={a.userId} email={a.email ?? "this user"} /> : null}
              </li>
            )
          })}
        </ul>

        <Card className="lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle>Add an admin</CardTitle>
            <CardDescription>
              Creates an invite-only account if the email is new. They need an authenticator before they can open the admin area.
              Only add people you trust fully.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GrantAdminForm />
          </CardContent>
        </Card>
      </div>
    </>
  )
}
