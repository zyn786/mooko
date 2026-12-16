import Link from "next/link"
import { ChevronRightIcon, GiftIcon } from "lucide-react"
import type { WalletCard } from "@/lib/engines/loyalty"

/** The guest's cards, one per restaurant. Each keeps its own stamps; nothing is shared across restaurants. */
export function WalletList({ cards }: { cards: WalletCard[] }) {
  return (
    <section aria-labelledby="wallet" className="space-y-3 rounded-2xl border bg-white p-6">
      <h2 id="wallet" className="font-heading text-lg font-semibold tracking-tight">
        Your loyalty cards
      </h2>
      <ul className="-mx-2 space-y-1">
        {cards.map((c) => (
          <li key={c.restaurantId}>
            <Link
              href={`/me/card/${c.slug}`}
              className="pressable flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted/60"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold break-words">{c.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {c.paused ? "Paused · " : ""}
                  {c.stamps} of {c.stampsRequired} stamps · {c.rewardLabel}
                </span>
              </span>
              {c.rewards > 0 ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-lime px-2.5 py-1 text-xs font-semibold text-brand-black">
                  <GiftIcon className="size-3.5" aria-hidden />
                  {c.rewards}
                  <span className="sr-only"> {c.rewards === 1 ? "reward" : "rewards"} ready</span>
                </span>
              ) : null}
              <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
