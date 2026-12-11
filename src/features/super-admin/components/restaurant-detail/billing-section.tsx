import Link from "next/link"
import { ChevronRightIcon } from "lucide-react"
import { cn } from "cn"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LIMIT_KINDS, limitNoun, limitState } from "@/features/subscriptions/limits"
import { getAdminRestaurantBilling } from "@/features/super-admin/queries"
import { formatMoney } from "@/lib/money"

const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })

const PAY_TONE: Record<string, string> = {
  approved: "bg-brand-lime text-brand-black",
  pending: "bg-amber-100 text-amber-900",
  under_review: "bg-amber-100 text-amber-900",
  rejected: "bg-red-100 text-red-800",
}

/** Usage against the plan's limits, then every payment the restaurant submitted. */
export async function BillingSection({ restaurantId }: { restaurantId: string }) {
  const { usage, payments } = await getAdminRestaurantBilling(restaurantId)

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Usage</CardTitle>
          <CardDescription>Against the current plan&apos;s limits (custom limits included).</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-4 sm:grid-cols-2">
            {LIMIT_KINDS.map((k) => {
              const u = usage[k]
              const state = limitState(u)
              const pct = u.limit ? Math.min(100, Math.round((u.used / u.limit) * 100)) : 0
              return (
                <li key={k}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="capitalize">{limitNoun(k, 2)}</span>
                    <span className="font-semibold tabular-nums">
                      {u.used.toLocaleString("en-PK")}
                      <span className="font-normal text-muted-foreground"> / {u.limit === null ? "∞" : u.limit.toLocaleString("en-PK")}</span>
                    </span>
                  </div>
                  <span aria-hidden className="mt-1.5 block h-2 overflow-hidden rounded-full bg-muted">
                    <span
                      className={cn(
                        "block h-full rounded-full",
                        state === "full" ? "bg-red-500" : state === "near" ? "bg-amber-500" : "bg-brand-black",
                      )}
                      style={{ width: `${u.limit === null ? 0 : Math.max(u.used ? 3 : 0, pct)}%` }}
                    />
                  </span>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payments</CardTitle>
          <CardDescription>Submitted by the owner, newest first.</CardDescription>
        </CardHeader>
        <CardContent>
          {payments.length ? (
            <ul className="divide-y">
              {payments.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/super-admin/payments/${p.id}`}
                    className="group flex min-h-14 items-center gap-3 py-2 text-sm"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium tabular-nums">
                        {formatMoney(p.amount_minor, p.currency)}
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          · {p.plan?.name ?? "Plan"} · {p.billing_interval}
                        </span>
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {p.method?.name ?? "Payment"} · ref {p.transaction_reference} · sent{" "}
                        {dayFmt.format(new Date(p.submitted_at))}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold capitalize",
                        PAY_TONE[p.status] ?? "bg-muted text-muted-foreground",
                      )}
                    >
                      {p.status.replace("_", " ")}
                    </span>
                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No payments submitted.</p>
          )}
        </CardContent>
      </Card>
    </>
  )
}
