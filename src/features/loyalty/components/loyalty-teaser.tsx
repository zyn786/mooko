import Link from "next/link"
import { ChevronRightIcon, StampIcon } from "lucide-react"
import { cn } from "cn"

/** Guest page: the restaurant's stamp card offer, linking to the guest's card. No guest data here (cached page). */
export function LoyaltyTeaser({ href, headline, className }: { href: string; headline: string; className?: string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn(
        "pressable flex min-h-16 items-center gap-3 rounded-2xl bg-brand-black px-4 py-3.5 text-white",
        className,
      )}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-lime text-brand-black">
        <StampIcon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-white/70">Loyalty card</span>
        <span className="block font-semibold break-words">{headline}</span>
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-white/70" aria-hidden />
    </Link>
  )
}
