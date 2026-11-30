import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { CategoryRow } from "@/features/super-admin/components/catalog-editors"
import { getAdminGate } from "@/features/super-admin/guard"
import { listCategoriesForAdmin } from "@/features/super-admin/queries"

export const metadata: Metadata = { title: "Categories" }

export default function CategoriesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const categories = await listCategoriesForAdmin()
  return (
    <>
      <PageHeader
        title="Business categories"
        description="Shown when creating restaurants. Inactive categories stay on existing restaurants but can't be picked."
      />
      <ul className="space-y-3">
        {categories.map((c) => (
          <li key={c.id}>
            <CategoryRow category={c} />
          </li>
        ))}
      </ul>
      <h2 className="mt-8 mb-3 text-lg font-semibold">Add a category</h2>
      <CategoryRow category={{ slug: "", name: "", sortOrder: (categories.at(-1)?.sortOrder ?? 0) + 10, isActive: true }} />
    </>
  )
}
