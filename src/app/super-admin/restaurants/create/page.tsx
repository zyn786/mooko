import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { getBusinessCategories } from "@/features/restaurants/queries"
import { CreateRestaurantForm } from "@/features/super-admin/components/create-restaurant-form"
import { getAdminGate } from "@/features/super-admin/guard"

export const metadata: Metadata = { title: "New restaurant" }

export default function CreateRestaurantPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Create />
    </Suspense>
  )
}

async function Create() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const categories = await getBusinessCategories()
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="New restaurant"
        description="Creates the restaurant (pending approval), its main branch, and invites the owner."
      />
      <CreateRestaurantForm categories={categories} />
    </div>
  )
}
