import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader } from "@/components/dashboard/page-states"
import { CategoryList, CategoryRow } from "@/features/super-admin/components/catalog-editors"
import { getAdminGate } from "@/features/super-admin/guard"
import { listCategoriesForAdmin } from "@/features/super-admin/queries"
import { AdminFormsSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Categories" }

export default function CategoriesPage() {
  return (
    <Suspense fallback={<AdminFormsSkeleton />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const categories = await listCategoriesForAdmin()
  const active = categories.filter((c) => c.isActive).length
  return (
    <>
      <PageHeader
        title="Business categories"
        description="Restaurants pick one when they sign up. Hidden categories stay on existing restaurants but can't be chosen by new ones."
      />

      <h2 className="mb-3 text-lg font-semibold">Add a category</h2>
      <CategoryRow category={{ slug: "", name: "", sortOrder: (categories.at(-1)?.sortOrder ?? 0) + 10, isActive: true }} />

      <div className="mt-8 mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-lg font-semibold">All categories</h2>
        <p className="text-sm text-muted-foreground">
          {active} shown · {categories.length - active} hidden
        </p>
      </div>
      {categories.length ? (
        <>
          <CategoryList categories={categories} />
          <p className="mt-3 text-xs text-muted-foreground">
            The number is the position in the category picker. Use the arrows to reorder.
          </p>
        </>
      ) : (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-muted-foreground border">
          No categories yet. Add the first one above.
        </p>
      )}
    </>
  )
}
