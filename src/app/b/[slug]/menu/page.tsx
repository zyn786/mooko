import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { preconnect } from "react-dom"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { BackToTop } from "@/features/menu/components/public/back-to-top"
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
  // Menu photos come from Cloudinary: open the connection while the page is still loading.
  // No crossOrigin: plain <img> requests use the credentialed pool, so only that connection is reused.
  preconnect("https://res.cloudinary.com")
  return (
    // relative: screen-reader-only text in the carousels needs a positioned ancestor, or it widens the page.
    <main className="relative min-h-dvh overflow-x-clip bg-background sm:py-6">
      <Suspense fallback={<MenuSkeleton />}>
        <MenuContent params={params} />
      </Suspense>
      <BackToTop />
    </main>
  )
}

async function MenuContent({ params }: Pick<PageProps<"/b/[slug]/menu">, "params">) {
  const { slug } = await params
  const r = await requirePublicRestaurant(slug.toLowerCase())
  if (!r.sections.menu) notFound()
  const menu = await getPublicMenu(r.id)

  return (
    <article className="push-in mx-auto min-h-dvh max-w-xl bg-background lg:max-w-5xl sm:min-h-0 sm:overflow-clip sm:rounded-3xl sm:border">
      <Tracker restaurantId={r.id} view="menu_view" />
      <MenuBrowser categories={menu.categories} restaurantName={r.name} restaurantSlug={r.slug} />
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
    <div className="mx-auto max-w-xl sm:rounded-3xl sm:border lg:max-w-5xl" aria-busy="true" aria-label="Loading menu">
      <div className="flex h-[3.25rem] items-center gap-2 border-b px-4">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="size-8 rounded-full" />
        <Skeleton className="h-5 w-32" />
        <Skeleton className="ml-auto size-11 rounded-full" />
      </div>
      <div className="space-y-4 px-4 py-4">
        <Skeleton className="h-5 w-28" />
        <div className="flex gap-2">
          <Skeleton className="h-11 w-14 rounded-full" />
          <Skeleton className="h-11 w-24 rounded-full" />
          <Skeleton className="h-11 w-24 rounded-full" />
        </div>
        <Skeleton className="h-6 w-32" />
        <div className="divide-y rounded-2xl border bg-white">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-3 px-4 py-3">
              <div className="flex-1 space-y-2 pt-1">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-5 w-1/3" />
              </div>
              <Skeleton className="size-[88px] rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
