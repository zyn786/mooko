import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { GrantAdminForm, RevokeAdminButton } from "@/features/super-admin/components/admin-users"
import { getAdminGate } from "@/features/super-admin/guard"
import { listPlatformAdmins } from "@/features/super-admin/queries"

export const metadata: Metadata = { title: "Admins" }

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })

export default function AdminsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const admins = await listPlatformAdmins()
  return (
    <>
      <PageHeader
        title="Platform admins"
        description="Admins can see and change every restaurant. Each must set up an authenticator app."
      />
      <Card>
        <CardContent>
          <ul className="divide-y">
            {admins.map((a) => (
              <li key={a.userId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium break-all">
                    {a.name ? `${a.name} · ` : ""}
                    {a.email ?? "unknown"}
                    {a.userId === gate.user.id ? <span className="text-muted-foreground"> (you)</span> : null}
                  </p>
                  <p className="text-sm text-muted-foreground">Admin since {dateFmt.format(new Date(a.since))}</p>
                </div>
                {a.userId !== gate.user.id && admins.length > 1 ? (
                  <RevokeAdminButton userId={a.userId} email={a.email ?? "this user"} />
                ) : null}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Add an admin</CardTitle>
          <CardDescription>Creates an invite-only account if the email is new. Only add people you trust fully.</CardDescription>
        </CardHeader>
        <CardContent>
          <GrantAdminForm />
        </CardContent>
      </Card>
    </>
  )
}
