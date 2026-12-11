import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader } from "@/components/dashboard/page-states"
import { PlanCard } from "@/features/super-admin/components/catalog-editors"
import { AdminSectionTabs } from "@/features/super-admin/components/section-tabs"
import { getAdminGate } from "@/features/super-admin/guard"
import { listPlansForAdmin } from "@/features/super-admin/queries"
import { AdminFormsSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Plans" }

export default function PlansPage() {
  return (
    <Suspense fallback={<AdminFormsSkeleton tabs />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const plans = await listPlansForAdmin()
  return (
    <>
      <PageHeader title="Subscriptions" description="Every restaurant's plan and trial, and the plans owners can buy." />
      <AdminSectionTabs section="subscriptions" />
      <p className="-mt-2 mb-5 text-sm text-muted-foreground">
        Prices and features owners see on their billing page. Limits are recorded for reference, not enforced yet.
      </p>
      <ul className="space-y-4">
        {plans.map((p) => (
          <li key={p.id}>
            <PlanCard plan={{ ...p, limits: (p.limits ?? {}) as Record<string, number> }} />
          </li>
        ))}
      </ul>
      <h2 className="mt-8 mb-3 text-lg font-semibold">Add a plan</h2>
      <PlanCard
        plan={{
          slug: "",
          name: "",
          description: null,
          price_minor: 0,
          price_yearly_minor: null,
          billing_period: "monthly",
          limits: {},
          features: [],
          is_active: true,
          sort_order: (plans.at(-1)?.sort_order ?? 0) + 10,
        }}
      />
    </>
  )
}
