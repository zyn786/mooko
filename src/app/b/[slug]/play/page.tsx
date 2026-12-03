import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ArrowRightIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { StackGame } from "@/features/game/stack-game"
import { getPublicRestaurant, requirePublicRestaurant } from "@/features/public-page/queries"

export async function generateMetadata({ params }: PageProps<"/b/[slug]/play">): Promise<Metadata> {
  const { slug } = await params
  const state = await getPublicRestaurant(slug.toLowerCase())
  return { title: state.kind === "active" ? `Play Stack · ${state.restaurant.name}` : "Stack", robots: { index: false } }
}

export default function PlayPage({ params }: PageProps<"/b/[slug]/play">) {
  return (
    <main className="min-h-dvh overflow-x-clip bg-background sm:py-6">
      <Suspense fallback={<Skeleton className="mx-auto h-dvh max-w-xl rounded-none sm:rounded-3xl" />}>
        <Play params={params} />
      </Suspense>
    </main>
  )
}

async function Play({ params }: Pick<PageProps<"/b/[slug]/play">, "params">) {
  const { slug } = await params
  const r = await requirePublicRestaurant(slug.toLowerCase())
  if (!r.sections.game) notFound()

  return (
    <article className="push-in-left mx-auto min-h-dvh max-w-xl bg-background sm:min-h-0 sm:rounded-3xl sm:border">
      <header className="safe-px safe-pt flex min-h-16 items-center justify-between gap-2 border-b border-black/5 sm:px-6">
        <div className="min-w-0">
          <h1 className="font-heading text-lg leading-tight font-bold">Stack</h1>
          <p className="truncate text-xs text-muted-foreground">A little game while you wait at {r.name}</p>
        </div>
        <Link
          href={`/b/${r.slug}`}
          className="pressable inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold"
        >
          Back <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </header>
      <div className="safe-px py-4 sm:px-6">
        <StackGame />
      </div>
      <footer className="safe-pb pb-6 text-center text-xs text-muted-foreground">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 hover:text-foreground">
          Powered by <Logo className="text-sm" />
        </Link>
      </footer>
    </article>
  )
}
