import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowLeftIcon, CheckIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"

/**
 * Register / sign-in layout (owner 2026-12-10): ≥1024px a lime brand panel on the left and the
 * form on the right; phones get the form alone on the canvas. Forms themselves are unchanged.
 */
export function AuthShell({
  step,
  title,
  intro,
  points,
  children,
  footer,
}: {
  /** e.g. [1, 2] renders "Step 1 of 2" with a two-part progress bar. */
  step?: [number, number]
  title: string
  intro: ReactNode
  /** Short true facts for the brand panel (desktop only). */
  points: string[]
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-lime p-12 lg:flex xl:p-16">
        {/* Lime rings would vanish on lime: the white/lime logo on a black pill instead. */}
        <Link
          href="/"
          aria-label="Mooko home"
          className="pressable relative inline-flex self-start rounded-full bg-brand-black px-5 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-black"
        >
          <Logo onDark still className="text-[24px]" />
        </Link>
        <div className="relative">
          <p className="font-heading text-[clamp(44px,4.6vw,68px)] leading-[0.95] font-extrabold tracking-[-0.05em]">
            One tap.
            <br />
            Everything
            <br />
            connected.
          </p>
          <ul className="mt-10 space-y-3 text-[16px] font-medium text-[#33401A]">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-3">
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime">
                  <CheckIcon className="size-3.5" strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-[13px] text-[#33401A]">Made for cafés and restaurants in Pakistan.</p>
      </aside>

      <section className="safe-px flex flex-col py-6 sm:py-8">
        <div className="mx-auto flex w-full max-w-[25rem] items-center justify-between">
          <Link href="/" aria-label="Mooko home" className="pressable relative hit-target inline-flex lg:hidden">
            <Logo className="text-[24px]" />
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[14px] font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeftIcon className="size-4" aria-hidden /> Back to site
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[25rem] flex-1 flex-col justify-center py-10">
          {step ? (
            <div className="mb-6">
              <p className="text-[13px] font-semibold text-muted-foreground tabular-nums">
                {`Step ${step[0]} of ${step[1]}`}
              </p>
              <div aria-hidden className="mt-2 flex gap-1.5">
                {Array.from({ length: step[1] }, (_, i) => (
                  <span key={i} className={`h-1 flex-1 rounded-full ${i < step[0] ? "bg-brand-black" : "bg-black/10"}`} />
                ))}
              </div>
            </div>
          ) : null}
          <h1 className="font-heading text-[34px] leading-[1.05] font-extrabold tracking-[-0.04em] text-balance">{title}</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">{intro}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 border-t border-black/[0.08] pt-6 text-[15px] text-muted-foreground">{footer}</p>
        </div>
      </section>
    </main>
  )
}

export const AUTH_LINK =
  "rounded-sm font-semibold text-foreground underline decoration-brand-lime-strong decoration-2 underline-offset-4 transition-colors hover:bg-brand-lime/50 hover:decoration-brand-black"
