import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { FileDownIcon, KeyRoundIcon, LogOutIcon, ShieldCheckIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import { PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { optionalServerEnv } from "@/config/server-env"
import { SUPPORT_EMAIL } from "@/config/site"
import { WeeklyDigestSwitch } from "@/features/notifications/components/weekly-digest-switch"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { signOutEverywhere } from "@/features/settings/actions"
import { AccountForm } from "@/features/settings/components/account-form"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { getMyNotificationPrefs, isNotificationsEnabled } from "@/lib/engines/notification"
import { createClient } from "@/lib/supabase/server"
import { AccountSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Account" }

/** Your details, the emails you get, how you sign in, and your data (Security and Privacy merged here, Step 8). */
export default function AccountPage() {
  return (
    <>
      <SettingsBack />
      <PageHeader title="Account" description="Your details, emails, sign-in and data." />
      <Suspense fallback={<AccountSkeleton />}>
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
  tone?: "default" | "danger"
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
          <div className="mt-1.5 space-y-2 text-sm text-muted-foreground">{children}</div>
        </div>
      </CardHeader>
    </Card>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="px-1 text-[0.8125rem] font-semibold text-muted-foreground sm:text-sm">
        {title}
      </h2>
      {children}
    </section>
  )
}

async function Content() {
  const access = await getRestaurantAccess()
  const { user, isAdmin } = access.ctx
  const owner = access.kind === "ok" && access.active.role === "owner" ? access.active : null
  const supabase = await createClient()
  const [{ data: profile }, prefs] = await Promise.all([
    supabase.from("profiles").select("email, full_name, phone").eq("id", user.id).single(),
    // The weekly summary is the owner's own email (the RPC returns null for managers).
    owner && isNotificationsEnabled() && isAnalyticsEnabled() ? getMyNotificationPrefs(owner.restaurant.id) : null,
  ])

  return (
    <div className="rise max-w-2xl space-y-8 [--i:1]">
      <AccountForm email={profile?.email ?? user.email ?? ""} fullName={profile?.full_name ?? ""} phone={profile?.phone ?? ""} />

      {owner && prefs ? (
        <Section id="account-emails" title="Emails">
          <WeeklyDigestSwitch
            restaurantId={owner.restaurant.id}
            enabled={prefs.weeklyDigest}
            emailConfigured={Boolean(optionalServerEnv("RESEND_API_KEY"))}
          />
        </Section>
      ) : null}

      <Section id="account-sign-in" title="Sign-in">
        <Row icon={KeyRoundIcon} title="How you sign in">
          <p>
            Mooko has no passwords. Each sign-in uses a one-time code sent to{" "}
            <span className="font-medium break-all text-foreground">{user.email}</span>, so keep that inbox secure.
          </p>
        </Row>

        {isAdmin ? (
          <Row icon={ShieldCheckIcon} title="Two-factor authentication">
            <span className="inline-flex rounded-full bg-brand-lime px-2 py-0.5 text-xs font-semibold text-brand-black">
              {user.aal === "aal2" ? "Verified in this session" : "Required for Super Admin"}
            </span>
            <p>
              {user.aal === "aal2"
                ? "Super Admin asks for your authenticator code at each sign-in."
                : "You'll be asked for your authenticator code when you open Super Admin."}
            </p>
          </Row>
        ) : null}

        <Row icon={LogOutIcon} title="Sign out everywhere" tone="danger">
          <p>Lost a phone or used a shared computer? This signs you out on every device, including this one.</p>
          <form action={signOutEverywhere} className="pt-2">
            <Button
              type="submit"
              variant="outline"
              className="h-11 w-full border-red-200 bg-white text-red-700 hover:bg-red-50 hover:text-red-800 sm:w-auto"
            >
              Sign out of all devices
            </Button>
          </form>
        </Row>
      </Section>

      <Section id="account-data" title="Your data">
        <Row icon={FileDownIcon} title="Get or delete your data">
          <p>
            For a copy of your restaurant&apos;s data, or to delete it, email{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-foreground underline underline-offset-2">
              {SUPPORT_EMAIL}
            </a>{" "}
            from your account email. Guests who ask about their feedback can be pointed to the same address.
          </p>
        </Row>
      </Section>

      <p className="px-1 text-sm text-muted-foreground">
        What Mooko records about your guests, and why:{" "}
        <Link href="/privacy" className="font-medium text-foreground underline underline-offset-2">
          Privacy policy
        </Link>
        .
      </p>
    </div>
  )
}
