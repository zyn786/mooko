import { ChevronDownIcon } from "lucide-react"

export type Term = { term: string; definition: string }

/**
 * Every definition on the Analytics page, once, behind one expander (instead of an info button on
 * each number).
 */
export function MetricGlossary({ terms }: { terms: Term[] }) {
  if (!terms.length) return null
  return (
    <details className="group mt-6 rounded-2xl border bg-white">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-medium [&::-webkit-details-marker]:hidden">
        What the numbers mean
        <ChevronDownIcon
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <dl className="grid gap-x-8 gap-y-3 border-t px-4 py-4 text-sm md:grid-cols-2">
        {terms.map((t) => (
          <div key={t.term}>
            <dt className="font-medium">{t.term}</dt>
            <dd className="text-muted-foreground">{t.definition}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
