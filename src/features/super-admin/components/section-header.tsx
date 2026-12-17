import type { ReactNode } from "react"
import { PageHeader } from "@/components/dashboard/page-states"
import { isV2Enabled } from "@/config/flags"
import { countContactRequests } from "../queries"
import { ADMIN_SECTIONS, type AdminSectionKey } from "../sections"
import { AdminSectionTabs } from "./section-tabs"

/**
 * A Super Admin section's heading and its tabs (UX audit Step 15): the H1 names the section, the
 * description is the open tab's (or the section's). Callers are behind the admin gate.
 */
export async function AdminSectionHeader({
  section,
  description = ADMIN_SECTIONS[section].description,
  actions,
}: {
  section: AdminSectionKey
  description?: ReactNode
  actions?: ReactNode
}) {
  const { title } = ADMIN_SECTIONS[section]
  const counts: Record<string, number> = section === "overview" ? { "/super-admin/inbox": (await countContactRequests()).new } : {}
  return (
    <>
      <PageHeader title={title} description={description} actions={actions} />
      <AdminSectionTabs section={section} v2Events={isV2Enabled("EVENTS")} counts={counts} />
    </>
  )
}
