import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ArrowLeftIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { FeedbackForm } from "@/features/feedback/components/feedback-form"
import { getPublicRestaurant } from "@/features/public-page/queries"

export async function generateMetadata({ params }: PageProps<"/feedback/[restaurantSlug]">): Promise<Metadata> {
  const { restaurantSlug } = await params
  const r = await getPublicRestaurant(restaurantSlug.toLowerCase())
  return { title: r ? `Feedback · ${r.name}` : "Feedback", robots: { index: false } }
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
  const r = await getPublicRestaurant(restaurantSlug.toLowerCase())
  if (!r || !r.sections.feedback) notFound()

  return (
    <article className="mx-auto min-h-dvh max-w-xl bg-white sm:min-h-0 sm:rounded-3xl sm:border">
      <Tracker restaurantId={r.id} />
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
          <h1 className="text-2xl leading-tight font-extrabold">Private feedback</h1>
        </div>
      </header>
      <div className="safe-px pt-4 pb-10 sm:px-6">
        <FeedbackForm
          restaurantId={r.id}
          restaurantSlug={r.slug}
          restaurantName={r.name}
          googleReviewUrl={r.sections.reviews ? r.googleReviewUrl : null}
        />
      </div>
      <footer className="safe-pb border-t py-6 text-center text-xs text-muted-foreground">
        <Link href="/" className="inline-flex items-center gap-2 hover:text-foreground">
          Powered by <Logo className="text-sm" />
        </Link>
      </footer>
    </article>
  )
}

function FormSkeleton() {
  return (
    <div className="mx-auto max-w-xl space-y-6 bg-white px-5 py-6 sm:rounded-3xl sm:border" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  )
}
