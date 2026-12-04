import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { XIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { FeedbackForm } from "@/features/feedback/components/feedback-form"
import { getPublicRestaurant, requirePublicRestaurant } from "@/features/public-page/queries"

export async function generateMetadata({ params }: PageProps<"/feedback/[restaurantSlug]">): Promise<Metadata> {
  const { restaurantSlug } = await params
  const state = await getPublicRestaurant(restaurantSlug.toLowerCase())
  return { title: state.kind === "active" ? `Feedback · ${state.restaurant.name}` : "Feedback", robots: { index: false } }
}

export default function FeedbackPage({ params }: PageProps<"/feedback/[restaurantSlug]">) {
  return (
    <main className="min-h-dvh bg-background sm:py-6">
      <Suspense fallback={<FormSkeleton />}>
        <Content params={params} />
      </Suspense>
    </main>
  )
}

async function Content({ params }: Pick<PageProps<"/feedback/[restaurantSlug]">, "params">) {
  const { restaurantSlug } = await params
  const r = await requirePublicRestaurant(restaurantSlug.toLowerCase())
  if (!r.sections.feedback) notFound()

  return (
    <article className="mx-auto min-h-dvh max-w-[35rem] bg-background sm:min-h-0 sm:rounded-3xl sm:border">
      <Tracker restaurantId={r.id} />
      <header className="safe-px safe-pt flex items-center justify-between gap-3 border-b border-black/5 py-3 sm:px-6">
        <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border bg-white px-3 py-1 text-xs font-semibold">
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-brand-lime-strong" />
          <span className="truncate">{r.name}</span>
        </span>
        <Link
          href={`/b/${r.slug}`}
          className="grid size-11 shrink-0 place-items-center rounded-full"
          aria-label={`Close feedback and go back to ${r.name}`}
        >
          <span className="grid size-9 place-items-center rounded-full border bg-white shadow-xs hover:bg-muted">
            <XIcon className="size-5" aria-hidden />
          </span>
        </Link>
      </header>
      <div className="safe-px pt-4 pb-6 sm:px-6">
        <FeedbackForm
          restaurantId={r.id}
          restaurantSlug={r.slug}
          restaurantName={r.name}
          googleReviewUrl={r.sections.reviews ? r.googleReviewUrl : null}
        />
      </div>
      <footer className="safe-pb pb-6 text-center text-xs text-muted-foreground">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 hover:text-foreground">
          Powered by <Logo className="text-sm" />
        </Link>
      </footer>
    </article>
  )
}

function FormSkeleton() {
  return (
    <div
      className="mx-auto max-w-[35rem] space-y-6 bg-white px-5 py-6 sm:rounded-3xl sm:border"
      aria-busy="true"
      aria-label="Loading"
    >
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  )
}
