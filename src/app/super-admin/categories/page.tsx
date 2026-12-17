import type { Metadata } from "next"
import { Suspense } from "react"
import { ChevronDownIcon, PlusIcon } from "lucide-react"
import { AdminSectionHeader } from "@/features/super-admin/components/section-header"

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
      <AdminSectionHeader
        section="platform"
        description="Restaurants pick one when they sign up. Hidden categories stay on existing restaurants but can't be chosen by new ones."
      />

      {/* Folded until needed (UX audit Step 15); open while the list is empty. */}
      <details className="group" open={categories.length === 0}>
        <summary className="pressable inline-flex h-11 cursor-pointer list-none items-center gap-2 rounded-xl border bg-white px-4 text-sm font-semibold hover:bg-muted [&::-webkit-details-marker]:hidden">
          <PlusIcon className="size-4" aria-hidden /> Add a category
          <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="mt-3">
          <CategoryRow category={{ slug: "", name: "", sortOrder: (categories.at(-1)?.sortOrder ?? 0) + 10, isActive: true }} />
        </div>
      </details>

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
