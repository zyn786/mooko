import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { preconnect } from "react-dom"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { MenuBrowser } from "@/features/menu/components/public/menu-browser"
import { isAiPicksEnabled } from "@/features/menu/ai-enabled"
import { getPublicMenu } from "@/features/menu/queries"
import { getCachedTakesOrders } from "@/features/orders/queries"
import { getPublicRestaurant, requirePublicRestaurant } from "@/features/public-page/queries"
import { isOrdersEnabled } from "@/lib/engines/order"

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
    <main className="relative min-h-dvh overflow-x-clip bg-background">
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
  const [menu, takesOrders] = await Promise.all([
    getPublicMenu(r.id),
    // V2 table orders (M8): only while the flag is on.
    isOrdersEnabled() ? getCachedTakesOrders(r.id) : false,
  ])

  return (
    <article className="push-in min-h-dvh bg-background">
      <Tracker restaurantId={r.id} view="menu_view" />
      <MenuBrowser
        categories={menu.categories}
        restaurantName={r.name}
        restaurantSlug={r.slug}
        place={(r.sections.contact ? r.address : null) ?? r.city}
        scanHint={takesOrders}
        ai={isAiPicksEnabled()}
      />
      {/* Room for the bottom bar and Mooko. */}
      <footer className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-center text-xs font-medium text-muted-foreground">
        <Link href="/" className="inline-flex min-h-11 items-center px-3 hover:text-foreground">
          Powered by Mooko
        </Link>
      </footer>
    </article>
  )
}

function MenuSkeleton() {
  return (
    <div className="mx-auto max-w-5xl md:px-3" aria-busy="true" aria-label="Loading menu">
      <div className="flex items-center gap-3 px-5 pt-3 pb-1">
        <Skeleton className="size-11 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      <div className="space-y-2.5 border-b px-5 pt-2 pb-2.5">
        <Skeleton className="h-11 w-full rounded-full" />
        <div className="flex gap-2 overflow-hidden">
          <Skeleton className="h-10 w-28 shrink-0 rounded-full" />
          <Skeleton className="h-10 w-24 shrink-0 rounded-full" />
          <Skeleton className="h-10 w-24 shrink-0 rounded-full" />
        </div>
      </div>
      <div className="space-y-3 px-5 py-5">
        <Skeleton className="h-7 w-32" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex gap-3.5 rounded-2xl border bg-white p-3.5">
            <div className="flex-1 space-y-2 pt-1">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-5 w-1/3" />
            </div>
            <Skeleton className="size-28 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  )
}
