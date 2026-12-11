import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { requireUser } from "@/features/auth/session"
import { AccountForm } from "@/features/settings/components/account-form"
import { createClient } from "@/lib/supabase/server"
import { AccountSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Account" }

export default function AccountPage() {
  return (
    <>
      <SettingsBack />
      <PageHeader title="Your account" description="Name, email and phone." />
      <Suspense fallback={<AccountSkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

async function Content() {
  const user = await requireUser("/dashboard/settings/account")
  const supabase = await createClient()
  const { data: profile } = await supabase.from("profiles").select("email, full_name, phone").eq("id", user.id).single()
  return (
    <AccountForm email={profile?.email ?? user.email ?? ""} fullName={profile?.full_name ?? ""} phone={profile?.phone ?? ""} />
  )
}
