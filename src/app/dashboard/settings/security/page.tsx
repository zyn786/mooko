import type { Metadata } from "next"
import { Suspense } from "react"
import { KeyRoundIcon, LogOutIcon, ShieldCheckIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import { PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { getDashboardContext } from "@/features/restaurants/context"
import { signOutEverywhere } from "@/features/settings/actions"
import { SecuritySkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Security" }

export default function SecurityPage() {
  return (
    <>
      <SettingsBack />
      <PageHeader title="Security" description="Where you are signed in." />
      <Suspense fallback={<SecuritySkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

function Row({
  icon: Icon,
  title,
  children,
  tone = "default",
}: {
  icon: LucideIcon
  title: string
  children: React.ReactNode
  tone?: "default" | "ok" | "danger"
}) {
  return (
    <Card className="gap-0">
      <CardHeader className="flex flex-row items-start gap-3">
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            tone === "danger" ? "bg-red-50 text-red-600" : "bg-brand-black text-brand-lime",
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <CardTitle className="flex flex-wrap items-center gap-2">{title}</CardTitle>
          <div className="mt-1.5 text-sm text-muted-foreground">{children}</div>
        </div>
      </CardHeader>
    </Card>
  )
}

async function Content() {
  const { user, isAdmin } = await getDashboardContext()
  return (
    <div className="rise space-y-4 [--i:1]">
      <Row icon={KeyRoundIcon} title="How you sign in">
        Mooko has no passwords. Each sign-in uses a one-time code sent to{" "}
        <span className="font-medium break-all text-foreground">{user.email}</span>, so keep that inbox secure.
      </Row>

      {isAdmin ? (
        <Row icon={ShieldCheckIcon} title="Two-factor authentication">
          <span className="mb-1.5 inline-flex rounded-full bg-brand-lime px-2 py-0.5 text-xs font-semibold text-brand-black">
            {user.aal === "aal2" ? "Verified in this session" : "Required for Super Admin"}
          </span>
          <span className="block">
            {user.aal === "aal2"
              ? "Super Admin asks for your authenticator code at each sign-in."
              : "You'll be asked for your authenticator code when you open Super Admin."}
          </span>
        </Row>
      ) : null}

      <Row icon={LogOutIcon} title="Sign out everywhere" tone="danger">
        <span className="block">
          Lost a phone or used a shared computer? This signs you out on every device, including this one.
        </span>
        <form action={signOutEverywhere} className="mt-4">
          <Button
            type="submit"
            variant="outline"
            className="h-11 w-full border-red-200 bg-white text-red-700 hover:bg-red-50 hover:text-red-800 sm:w-auto"
          >
            Sign out of all devices
          </Button>
        </form>
      </Row>
    </div>
  )
}
