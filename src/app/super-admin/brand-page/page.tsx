import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { ExternalLinkIcon } from "lucide-react"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { BrandPageEditor } from "@/features/brand-page/components/brand-page-editor"
import { getBrandPage } from "@/features/brand-page/queries"
import { getAdminGate } from "@/features/super-admin/guard"

export const metadata: Metadata = { title: "Mooko page" }

export default function BrandPageAdmin() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const page = await getBrandPage()
  return (
    <>
      <PageHeader
        title="Mooko page"
        description="Mooko's own link page at mooko.app/b/mooko, for your bio, cards and table tents. Changes go live when you save."
        actions={
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/b/mooko" target="_blank" rel="noopener">
              <ExternalLinkIcon aria-hidden /> View page
            </Link>
          </Button>
        }
      />
      <div className="max-w-4xl">
        <BrandPageEditor initial={page} />
      </div>
    </>
  )
}
