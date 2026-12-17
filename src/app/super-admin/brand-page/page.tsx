import { createHash } from "node:crypto"
import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { ExternalLinkIcon } from "lucide-react"

import { LivePreview } from "@/components/dashboard/live-preview"
import { Button } from "@/components/ui/button"
import { AdminSectionHeader } from "@/features/super-admin/components/section-header"
import { BrandPageEditor } from "@/features/brand-page/components/brand-page-editor"
import { getBrandPage } from "@/features/brand-page/queries"
import { getAdminGate } from "@/features/super-admin/guard"
import { AdminFormsSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Mooko page" }

export default function BrandPageAdmin() {
  return (
    <Suspense fallback={<AdminFormsSkeleton cards={4} action />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const page = await getBrandPage()
  // Saving refreshes this page; a new version reloads the preview so it shows the saved page.
  const version = createHash("sha1").update(JSON.stringify(page)).digest("hex").slice(0, 12)
  return (
    <>
      <AdminSectionHeader
        section="platform"
        description="Mooko's own link page at mooko.app/b/mooko, for your bio, cards and table tents. Changes go live when you save."
        actions={
          <Button asChild variant="outline" className="h-11">
            <Link href="/b/mooko" target="_blank" rel="noopener">
              <ExternalLinkIcon aria-hidden /> View page
            </Link>
          </Button>
        }
      />
      <div className="flex items-start gap-8">
        <div className="max-w-4xl min-w-0 flex-1">
          <BrandPageEditor initial={page} />
        </div>
        <LivePreview slug="mooko" live version={version} />
      </div>
    </>
  )
}
