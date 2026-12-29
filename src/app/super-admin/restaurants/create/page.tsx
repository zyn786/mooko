import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader } from "@/components/dashboard/page-states"
import { getBusinessCategories } from "@/features/restaurants/queries"
import { CreateRestaurantForm } from "@/features/super-admin/components/create-restaurant-form"
import { getAdminGate } from "@/features/super-admin/guard"
import { AdminFormsSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "New restaurant" }

export default function CreateRestaurantPage() {
  return (
    <Suspense fallback={<AdminFormsSkeleton narrow />}>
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
        description="Creates the restaurant (pending, or approved with Approve now), its main branch, and invites the owner."
      />
      <CreateRestaurantForm categories={categories} />
    </div>
  )
}
