import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ArrowLeftIcon, UtensilsIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { CategoryNav } from "@/features/menu/components/category-nav"
import { getPublicMenu, type MenuItem } from "@/features/menu/queries"
import { getPublicRestaurant } from "@/features/public-page/queries"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"

export async function generateMetadata({ params }: PageProps<"/b/[slug]/menu">): Promise<Metadata> {
  const { slug } = await params
  const r = await getPublicRestaurant(slug.toLowerCase())
  if (!r) return { title: "Menu not found", robots: { index: false } }
  return {
    title: `Menu · ${r.name}`,
    description: `Browse the menu at ${r.name}${r.city ? `, ${r.city}` : ""}.`,
    alternates: { canonical: `/b/${r.slug}/menu` },
  }
}

export default function MenuPage({ params }: PageProps<"/b/[slug]/menu">) {
  return (
    <main className="min-h-dvh bg-background sm:py-6">
      <Suspense fallback={<MenuSkeleton />}>
        <MenuContent params={params} />
      </Suspense>
    </main>
  )
}

async function MenuContent({ params }: Pick<PageProps<"/b/[slug]/menu">, "params">) {
  const { slug } = await params
  const r = await getPublicRestaurant(slug.toLowerCase())
  if (!r || !r.sections.menu) notFound()
  const menu = await getPublicMenu(r.id)

  return (
    <article className="mx-auto min-h-dvh max-w-xl bg-white sm:min-h-0 sm:rounded-3xl sm:border">
      <Tracker restaurantId={r.id} view="menu_view" />
      <header className="safe-px safe-pt flex items-center gap-3 pt-4 pb-2 sm:px-6">
        <Link
          href={`/b/${r.slug}`}
          className="grid size-11 shrink-0 place-items-center rounded-full border hover:bg-muted"
          aria-label={`Back to ${r.name}`}
        >
          <ArrowLeftIcon className="size-5" aria-hidden />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-sm text-muted-foreground">{r.name}</p>
          <h1 className="text-2xl leading-tight font-extrabold">Menu</h1>
        </div>
      </header>

      {menu.categories.length === 0 ? (
        <div className="safe-px flex flex-col items-center gap-3 py-16 text-center sm:px-6">
          <span className="grid size-12 place-items-center rounded-full bg-muted">
            <UtensilsIcon className="size-5" aria-hidden />
          </span>
          <p className="font-heading font-semibold">Menu coming soon</p>
          <p className="max-w-xs text-sm text-muted-foreground">Ask our team what&apos;s on today.</p>
        </div>
      ) : (
        <div className="safe-px pb-10 sm:px-6">
          <CategoryNav categories={menu.categories.map((c) => ({ id: c.id, name: c.name }))} />
          {menu.categories.map((category, ci) => (
            <section key={category.id} id={`cat-${category.id}`} className="scroll-mt-20 pt-6" aria-label={category.name}>
              <h2 className="text-xl font-bold">{category.name}</h2>
              {category.description ? <p className="mt-1 text-sm text-muted-foreground">{category.description}</p> : null}
              <ul className="mt-3 divide-y">
                {category.items.map((item, ii) => (
                  <MenuRow key={item.id} item={item} eager={ci === 0 && ii < 4} />
                ))}
              </ul>
            </section>
          ))}
          <p className="mt-8 text-center text-xs text-muted-foreground">
            Prices in {menu.categories[0]?.items[0]?.currency ?? "PKR"}. Ask staff about allergens.
          </p>
        </div>
      )}

      <footer className="safe-pb border-t py-6 text-center text-xs text-muted-foreground">
        <Link href="/" className="inline-flex items-center gap-2 hover:text-foreground">
          Powered by <Logo className="text-sm" />
        </Link>
      </footer>
    </article>
  )
}

function MenuRow({ item, eager }: { item: MenuItem; eager: boolean }) {
  return (
    <li className="flex gap-4 py-4" aria-disabled={!item.isAvailable || undefined}>
      <div className={item.isAvailable ? "min-w-0 flex-1" : "min-w-0 flex-1 opacity-60"}>
        <p className="font-semibold">{item.name}</p>
        {item.description ? (
          <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{item.description}</p>
        ) : null}
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">
          {formatMoney(item.priceMinor, item.currency)}
          {!item.isAvailable ? (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              Unavailable
            </span>
          ) : null}
        </p>
      </div>
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary resizes and picks the format
        <img
          src={cldUrl(item.imageUrl, { width: 192, height: 192 })}
          srcSet={`${cldUrl(item.imageUrl, { width: 192, height: 192 })} 1x, ${cldUrl(item.imageUrl, { width: 288, height: 288 })} 1.5x, ${cldUrl(item.imageUrl, { width: 384, height: 384 })} 2x`}
          alt={item.name}
          width={96}
          height={96}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className={item.isAvailable ? "size-24 shrink-0 rounded-xl object-cover" : "size-24 shrink-0 rounded-xl object-cover grayscale"}
        />
      ) : null}
    </li>
  )
}

function MenuSkeleton() {
  return (
    <div className="mx-auto max-w-xl space-y-4 bg-white px-5 py-6 sm:rounded-3xl sm:border" aria-busy="true" aria-label="Loading menu">
      <Skeleton className="h-8 w-32" />
      <div className="flex gap-2">
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-4 py-2">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="size-24 rounded-xl" />
        </div>
      ))}
    </div>
  )
}
