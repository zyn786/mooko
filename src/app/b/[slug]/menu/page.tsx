import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { MenuBrowser } from "@/features/menu/components/public/menu-browser"
import { getPublicMenu } from "@/features/menu/queries"
import { getPublicRestaurant, requirePublicRestaurant } from "@/features/public-page/queries"

export async function generateMetadata({ params }: PageProps<"/b/[slug]/menu">): Promise<Metadata> {
  const { slug } = await params
  const state = await getPublicRestaurant(slug.toLowerCase())
  if (state.kind !== "active") return { title: "Mooko", robots: { index: false } }
  const r = state.restaurant
  return {
    title: `Menu · ${r.name}`,
    description: `Browse the menu at ${r.name}${r.city ? `, ${r.city}` : ""}.`,
    alternates: { canonical: `/b/${r.slug}/menu` },
  }
}

export default function MenuPage({ params }: PageProps<"/b/[slug]/menu">) {
  return (
    <main className="min-h-dvh overflow-x-clip bg-background sm:py-6">
      <Suspense fallback={<MenuSkeleton />}>
        <MenuContent params={params} />
      </Suspense>
    </main>
  )
}

async function MenuContent({ params }: Pick<PageProps<"/b/[slug]/menu">, "params">) {
  const { slug } = await params
  const r = await requirePublicRestaurant(slug.toLowerCase())
  if (!r.sections.menu) notFound()
  const menu = await getPublicMenu(r.id)

  return (
    <article className="push-in mx-auto min-h-dvh max-w-xl bg-background sm:min-h-0 sm:overflow-hidden sm:rounded-3xl sm:border">
      <Tracker restaurantId={r.id} view="menu_view" />
      <MenuBrowser categories={menu.categories} restaurantName={r.name} restaurantSlug={r.slug} logoUrl={r.logoUrl} />
      <footer className="safe-pb border-t py-6 text-center text-xs text-muted-foreground">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 hover:text-foreground">
          Powered by <Logo className="text-sm" />
        </Link>
      </footer>
    </article>
  )
}

function MenuSkeleton() {
  return (
    <div className="mx-auto max-w-xl space-y-4 px-5 py-4 sm:rounded-3xl sm:border" aria-busy="true" aria-label="Loading menu">
      <div className="flex items-center gap-3 pb-2">
        <Skeleton className="size-11 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="flex gap-2">
        <Skeleton className="h-10 w-14 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex gap-3 rounded-2xl border bg-white p-3">
          <Skeleton className="size-20 rounded-xl" />
          <div className="flex-1 space-y-2 pt-1">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}
