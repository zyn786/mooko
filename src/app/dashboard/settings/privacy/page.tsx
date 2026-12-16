import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { BarChart3Icon, FileDownIcon, MessageSquareHeartIcon, UserRoundIcon, WifiIcon, type LucideIcon } from "lucide-react"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { SUPPORT_EMAIL } from "@/config/site"
import { EVENT_METRICS, METRICS } from "@/features/analytics/metrics"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { isCustomersEnabled } from "@/lib/engines/identity"
import { PrivacySettingsSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Privacy & data" }

export default function PrivacySettingsPage() {
  return (
    <>
      <SettingsBack />
      <PageHeader title="Privacy & data" description="What Mooko records about your guests, and how to get your data." />
      <Suspense fallback={<PrivacySettingsSkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

function Row({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <Card className="gap-0">
      <CardHeader className="flex flex-row items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <CardTitle>{title}</CardTitle>
          <div className="mt-1.5 space-y-2 text-sm text-muted-foreground">{children}</div>
        </div>
      </CardHeader>
    </Card>
  )
}

async function Content() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />
  const name = access.active.restaurant.name

  return (
    <div className="rise max-w-2xl space-y-4 [--i:1]">
      <Row icon={BarChart3Icon} title="Visit analytics">
        <p>
          Guests never need an account, and Mooko sets no advertising or tracking cookies. For your analytics we record only
          what happened and when:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>{METRICS.scans.label}</li>
          {EVENT_METRICS.map((m) => (
            <li key={m}>{METRICS[m].label}</li>
          ))}
        </ul>
        <p>
          To count visitors once per day, each event carries an anonymous daily code made from the guest&apos;s network address
          and browser, scrambled with a secret key. It can&apos;t be turned back into an address and changes every day. No names,
          phone numbers or locations are stored.
        </p>
      </Row>

      <Row icon={MessageSquareHeartIcon} title="Private feedback">
        <p>
          Feedback goes only to {name}&apos;s team, never to a public page. Guests leave a name and phone number so your
          team can follow up. Star ratings may count toward the average rating on your public page; comments are never shown there.
        </p>
        <p>
          Owners and managers can download feedback as a CSV, including guests&apos; contact details. Keep that file
          private and only use it to follow up on the guest&apos;s feedback.
        </p>
      </Row>

      {isCustomersEnabled() ? (
        <Row icon={UserRoundIcon} title="Guest profiles">
          <p>
            Guests can choose to create a Mooko profile with their name, an email, a birthday (day and month only) and a
            WhatsApp number they confirm by sending Mooko one message. Mooko never sends WhatsApp messages.
          </p>
          <p>
            A profile belongs to the guest: your team can&apos;t see or export it, and the guest can delete it at any time. A
            profile sets one cookie on the guest&apos;s browser; browsing your page without one sets none.
          </p>
        </Row>
      ) : null}

      <Row icon={WifiIcon} title="Wi-Fi password">
        <p>Stored encrypted and sent to a guest&apos;s phone only when they tap Wi-Fi. It is never saved for offline use.</p>
      </Row>

      <Row icon={FileDownIcon} title="Get or delete your data">
        <p>
          For a copy of your restaurant&apos;s data, or to delete it, email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-foreground underline underline-offset-2">
            {SUPPORT_EMAIL}
          </a>{" "}
          from your account email. Guests who ask you about their feedback can be pointed to the same address.
        </p>
        <p>
          Full details:{" "}
          <Link href="/privacy" className="font-medium text-foreground underline underline-offset-2">
            Mooko privacy policy
          </Link>
          .
        </p>
      </Row>
    </div>
  )
}
