import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { PlanCard } from "@/features/super-admin/components/catalog-editors"
import { getAdminGate } from "@/features/super-admin/guard"
import { listPlansForAdmin } from "@/features/super-admin/queries"

export const metadata: Metadata = { title: "Plans" }

export default function PlansPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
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
      <PageHeader
        title="Plans"
        description="Billing is manual in V1 — assign plans on each restaurant's page. Limits are recorded for reference and not enforced yet."
      />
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
