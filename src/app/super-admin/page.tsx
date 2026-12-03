import Link from "next/link"
import { Suspense } from "react"
import { PlusIcon } from "lucide-react"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { AuditTable } from "@/features/super-admin/components/audit-table"
import { getAdminGate } from "@/features/super-admin/guard"
import { getPlatformOverview } from "@/features/super-admin/queries"

export default function SuperAdminHome() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  )
}

async function Overview() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const o = await getPlatformOverview()

  return (
    <>
      <PageHeader
        title="Platform overview"
        actions={
          <Button asChild className="h-11">
            <Link href="/super-admin/restaurants/create">
              <PlusIcon aria-hidden /> New restaurant
            </Link>
          </Button>
        }
      />
      <section aria-label="Restaurants" className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatTile label="Restaurants" value={o.total} definition="All restaurants on Mooko, in any status." />
        <StatTile label="Active" value={o.active} definition="Approved restaurants (public if also published)." />
        <StatTile label="Pending" value={o.pending} definition="Created but not yet approved." />
        <StatTile label="Suspended" value={o.suspended} definition="Public page offline; team can't edit." />
        <StatTile label="Archived" value={o.archived} definition="Closed restaurants kept for history." />
      </section>
      <h2 className="mt-8 mb-3 text-lg font-semibold">Subscriptions</h2>
      <section aria-label="Subscriptions" className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatTile label="Free trial" value={o.trialing} definition="Restaurants currently on the 30-day free trial." />
        <StatTile label="Active subs" value={o.subActive} definition="Restaurants with an active paid subscription." />
        <StatTile label="Expired" value={o.subExpired} definition="Trial or subscription elapsed — public links redirect to the homepage." />
        <StatTile label="Payments to review" value={o.paymentsPending} definition="Pending / under-review payment submissions." />
        <StatTile label="Total restaurants" value={o.total} definition="All restaurants on the platform." />
      </section>
      <section aria-label="Payment decisions" className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatTile label="Revenue this month" value={o.revenueMonth} suffix="PKR" definition="Approved (verified) PKR payments this calendar month, Pakistan time. Pending and rejected payments never count." />
        <StatTile label="Revenue this year" value={o.revenueYear} suffix="PKR" definition="Approved (verified) PKR payments this calendar year, Pakistan time." />
        <StatTile label="Approved payments" value={o.paymentsApproved} definition="Payment submissions approved (all time)." />
        <StatTile label="Rejected payments" value={o.paymentsRejected} definition="Payment submissions rejected (all time)." />
        <StatTile label="Trial conversion" value={o.trialConversion} suffix="%" definition="Restaurants on an active paid subscription ÷ all restaurants." />
      </section>
      <h2 className="mt-8 mb-3 text-lg font-semibold">Last 30 days</h2>
      <section aria-label="Platform activity" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Page views" value={o.views30} definition="Restaurant page opens across all restaurants." />
        <StatTile label="QR & NFC scans" value={o.scans30} definition="Scans of all Mooko codes and tags." />
        <StatTile label="Feedback" value={o.feedback30} definition="Private feedback submitted to all restaurants." />
        <StatTile label="Team members" value={o.teamMembers} definition="Active owner/manager memberships (all time)." />
      </section>
      <Card className="mt-8">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent activity</CardTitle>
          <Link href="/super-admin/audit-logs" className="text-sm font-medium underline-offset-4 hover:underline">
            Full audit log
          </Link>
        </CardHeader>
        <CardContent>
          <AuditTable rows={o.recent} />
        </CardContent>
      </Card>
    </>
  )
}
