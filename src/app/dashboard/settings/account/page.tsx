import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { SettingsTabs } from "@/components/dashboard/settings-tabs"
import { requireUser } from "@/features/auth/session"
import { AccountForm } from "@/features/settings/components/account-form"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Account" }

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsTabs />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

async function Content() {
  const user = await requireUser("/dashboard/settings/account")
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from("profiles")
    .select("email, full_name, phone")
    .eq("id", user.id)
    .single()
  return (
    <AccountForm
      email={profile?.email ?? user.email ?? ""}
      fullName={profile?.full_name ?? ""}
      phone={profile?.phone ?? ""}
    />
  )
}
