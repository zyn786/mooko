import Link from "next/link"
import { ArrowRightIcon, UtensilsIcon } from "lucide-react"

/** The lime link to the menu, with a real count line. On the page (#menu-card) and in the bottom bar. */
export function MenuCard({ href, detail }: { href: string; detail: string }) {
  return (
    <Link
      href={href}
      className="group pressable flex w-full items-center gap-3 rounded-2xl bg-brand-lime bg-linear-to-b from-[#D3F889] to-brand-lime p-3 pr-4 text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime">
        <UtensilsIcon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-heading text-lg leading-6 font-semibold tracking-tight max-[359px]:text-base">Explore the menu</span>
        <span className="block text-[0.8125rem] leading-[1.1875rem] text-brand-black/70 tabular-nums max-[359px]:text-[0.75rem]">{detail}</span>
      </span>
      <ArrowRightIcon
        className="size-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
        aria-hidden
      />
    </Link>
  )
}
