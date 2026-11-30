import type { Metadata } from "next"
import { Suspense } from "react"
import { KeyRoundIcon, LogOutIcon, ShieldCheckIcon } from "lucide-react"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { SettingsTabs } from "@/components/dashboard/settings-tabs"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getDashboardContext } from "@/features/restaurants/context"
import { signOutEverywhere } from "@/features/settings/actions"

export const metadata: Metadata = { title: "Security" }

export default function SecurityPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsTabs />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

async function Content() {
  const { user, isAdmin } = await getDashboardContext()
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRoundIcon className="size-5" aria-hidden /> How you sign in
          </CardTitle>
          <CardDescription>
            Mooko has no passwords. Each sign-in uses a one-time code sent to {user.email}, so keep that inbox
            secure.
          </CardDescription>
        </CardHeader>
      </Card>

      {isAdmin ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheckIcon className="size-5" aria-hidden /> Two-factor authentication
            </CardTitle>
            <CardDescription>
              Required for Super Admin.{" "}
              {user.aal === "aal2" ? "Verified in this session." : "You'll be asked for your authenticator code when you open Super Admin."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LogOutIcon className="size-5" aria-hidden /> Sign out everywhere
          </CardTitle>
          <CardDescription>
            Lost a phone or used a shared computer? This signs you out on every device, including this one.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={signOutEverywhere}>
            <Button type="submit" variant="outline" className="h-11 bg-white">
              Sign out of all devices
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
