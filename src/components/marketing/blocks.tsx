import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowRightIcon, CopyIcon, MessageSquareHeartIcon, StarIcon, UtensilsIcon, WifiIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { SiteFooter, SiteHeader } from "./site-header"

/** Section eyebrow: 13px sentence case on phones, the uppercase label from 1024px. */
export const EYEBROW = "text-[0.8125rem] font-semibold lg:text-sm lg:tracking-wide lg:uppercase"

export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  )
}

export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <section className="safe-px">
      <div className="mx-auto max-w-3xl pt-14 pb-10 text-center sm:pt-20">
        <p className={cn("rise", EYEBROW, "text-muted-foreground")}>{eyebrow}</p>
        <h1 className="rise mt-3 text-4xl leading-[1.05] font-extrabold text-balance sm:text-6xl [--i:1]">{title}</h1>
        {children ? (
          <div className="rise mx-auto mt-5 max-w-2xl text-lg text-pretty text-muted-foreground [--i:2]">{children}</div>
        ) : null}
      </div>
    </section>
  )
}

export function Section({
  eyebrow,
  title,
  intro,
  children,
  className,
  id,
  background,
  onLime,
}: {
  eyebrow?: string
  title: string
  intro?: ReactNode
  children: ReactNode
  className?: string
  id?: string
  /** Decorative background layers, rendered behind the section content. */
  background?: ReactNode
  /** Lime background: grey text fails contrast there (~4:1), so the header uses near-black. */
  onLime?: boolean
}) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={cn("safe-px relative cv-auto py-16 sm:py-24", className)}
    >
      {background}
      <div className="relative mx-auto max-w-6xl">
        <div className="reveal max-w-2xl">
          {eyebrow ? (
            <p
              className={cn(EYEBROW, onLime ? "text-brand-black/75" : "text-muted-foreground")}
            >
              {eyebrow}
            </p>
          ) : null}
          <h2
            id={id ? `${id}-title` : undefined}
            className={cn("text-3xl font-extrabold text-balance sm:text-4xl", eyebrow && "mt-3")}
          >
            {title}
          </h2>
          {intro ? (
            <p className={cn("mt-3 text-lg text-pretty", onLime ? "text-brand-black/75" : "text-muted-foreground")}>{intro}</p>
          ) : null}
        </div>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  )
}

/**
 * The real Mooko QR code — https://mooko.app, error correction M, generated with the
 * repo's own `qrcode` library. Inlined as SVG modules; decorative in marketing
 * mockups (aria-hidden) but genuinely scannable.
 */
export function QrSvgMini({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 25 25" shapeRendering="crispEdges" className={className} aria-hidden>
      <path
        fill="#111111"
        d="M0 0h7v1h-7zM9 0h1v1h-1zM11 0h1v1h-1zM13 0h1v1h-1zM15 0h1v1h-1zM18 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM11 1h5v1h-5zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h3v1h-3zM12 2h2v1h-2zM15 2h1v1h-1zM18 2h1v1h-1zM20 2h3v1h-3zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM10 3h1v1h-1zM14 3h3v1h-3zM18 3h1v1h-1zM20 3h3v1h-3zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h3v1h-3zM12 4h1v1h-1zM16 4h1v1h-1zM18 4h1v1h-1zM20 4h3v1h-3zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM15 5h1v1h-1zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h7v1h-7zM8 7h1v1h-1zM12 7h1v1h-1zM14 7h2v1h-2zM0 8h1v1h-1zM2 8h5v1h-5zM15 8h2v1h-2zM18 8h5v1h-5zM3 9h2v1h-2zM7 9h3v1h-3zM11 9h1v1h-1zM13 9h2v1h-2zM16 9h1v1h-1zM19 9h1v1h-1zM23 9h1v1h-1zM1 10h2v1h-2zM5 10h2v1h-2zM8 10h2v1h-2zM13 10h5v1h-5zM19 10h1v1h-1zM21 10h1v1h-1zM23 10h2v1h-2zM1 11h1v1h-1zM7 11h1v1h-1zM12 11h2v1h-2zM15 11h1v1h-1zM17 11h1v1h-1zM19 11h2v1h-2zM24 11h1v1h-1zM1 12h1v1h-1zM3 12h4v1h-4zM8 12h5v1h-5zM14 12h2v1h-2zM17 12h2v1h-2zM20 12h1v1h-1zM22 12h3v1h-3zM0 13h5v1h-5zM9 13h1v1h-1zM16 13h1v1h-1zM19 13h1v1h-1zM21 13h1v1h-1zM23 13h1v1h-1zM0 14h1v1h-1zM2 14h2v1h-2zM5 14h2v1h-2zM9 14h1v1h-1zM11 14h2v1h-2zM15 14h1v1h-1zM17 14h1v1h-1zM19 14h3v1h-3zM23 14h2v1h-2zM0 15h1v1h-1zM2 15h2v1h-2zM5 15h1v1h-1zM10 15h2v1h-2zM14 15h1v1h-1zM16 15h2v1h-2zM19 15h2v1h-2zM24 15h1v1h-1zM0 16h1v1h-1zM3 16h2v1h-2zM6 16h1v1h-1zM8 16h1v1h-1zM11 16h1v1h-1zM16 16h5v1h-5zM22 16h1v1h-1zM8 17h2v1h-2zM12 17h5v1h-5zM20 17h2v1h-2zM0 18h7v1h-7zM13 18h2v1h-2zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM22 18h3v1h-3zM0 19h1v1h-1zM6 19h1v1h-1zM8 19h2v1h-2zM12 19h2v1h-2zM15 19h2v1h-2zM20 19h2v1h-2zM23 19h2v1h-2zM0 20h1v1h-1zM2 20h3v1h-3zM6 20h1v1h-1zM8 20h1v1h-1zM10 20h1v1h-1zM12 20h1v1h-1zM14 20h7v1h-7zM22 20h1v1h-1zM24 20h1v1h-1zM0 21h1v1h-1zM2 21h3v1h-3zM6 21h1v1h-1zM8 21h1v1h-1zM16 21h3v1h-3zM20 21h5v1h-5zM0 22h1v1h-1zM2 22h3v1h-3zM6 22h1v1h-1zM8 22h5v1h-5zM16 22h1v1h-1zM21 22h2v1h-2zM24 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM9 23h1v1h-1zM11 23h1v1h-1zM14 23h3v1h-3zM19 23h3v1h-3zM24 23h1v1h-1zM0 24h7v1h-7zM8 24h2v1h-2zM11 24h1v1h-1zM17 24h1v1h-1zM19 24h6v1h-6z"
      />
    </svg>
  )
}

export function CtaBand() {
  return (
    <section className="safe-px pb-20">
      <div className="reveal relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-brand-lime px-6 py-16 text-brand-black sm:px-12 lg:py-20">
        {/* Layered background: dot pattern, soft light glow, slow shapes, top hairline */}
        <span aria-hidden className="bg-dots absolute inset-0" />
        <span
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(50%_70%_at_72%_45%,rgb(255_255_255/0.35),transparent_65%)]"
        />
        <span aria-hidden className="float-slow absolute -bottom-28 -left-24 size-72 rounded-full border border-brand-black/10" />
        <span
          aria-hidden
          className="float-slow absolute -top-24 right-1/4 size-44 rounded-full border border-brand-black/15 [animation-delay:-4.5s]"
        />
        <span
          aria-hidden
          className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
        />
        <div className="relative text-center">
          <h2 className="rise text-3xl font-extrabold text-balance sm:text-4xl">Your restaurant, one tap away.</h2>
          <p className="rise mx-auto mt-3 max-w-xl text-brand-black/70 [--i:1]">
            Register in two minutes. 30-day free trial, no credit card.
          </p>
          <div className="rise mt-8 flex flex-col justify-center gap-3 sm:flex-row [--i:2]">
            <Button
              asChild
              size="lg"
              className="group pop h-12 rounded-full bg-brand-black px-7 text-base text-white hover:bg-brand-black/85 [--i:2]"
            >
              <Link href="/register">
                Register your restaurant{" "}
                <ArrowRightIcon className="transition-transform duration-300" aria-hidden />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="h-12 rounded-full px-7 text-base text-brand-black hover:bg-brand-black/10 hover:text-brand-black"
            >
              <Link href="/#contact">Talk to us</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

/**
 * Marketing illustration of a guest page, filled with an invented example café
 * ("Chai Courtyard"); purely decorative (aria-hidden).
 * Motion: cards arrive once (no idle loops — slow oscillation is a vestibular trigger).
 */
export function PhoneIllustration() {
  const featured = [
    { emoji: "🫖", name: "Doodh Patti Karak", note: "Cardamom, saffron", price: "PKR 280" },
    { emoji: "🥞", name: "Nutella Paratha", note: "Crisp & flaky", price: "PKR 540" },
  ]
  return (
    <div aria-hidden className="relative mx-auto w-fit [perspective:1400px]">
      {/* Floating detail cards (arrive once, then rest) */}
      <div className="pop absolute top-20 -left-24 z-20 hidden w-48 rounded-2xl bg-white/85 p-3.5 shadow-[0_20px_50px_rgb(17_17_17/0.15)] ring-1 ring-black/5 backdrop-blur-xl sm:block [--i:6]">
        <p className="text-[0.625rem] font-semibold tracking-wide text-muted-foreground uppercase">New private feedback</p>
        <p className="mt-1.5 flex gap-0.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <StarIcon key={i} className="size-3.5 fill-amber-400 stroke-amber-500" />
          ))}
        </p>
        <p className="mt-1.5 text-xs leading-snug font-medium">&ldquo;Best karak in town, and the Wi-Fi just works.&rdquo;</p>
        <p className="mt-1 text-[0.625rem] text-muted-foreground">Just now</p>
      </div>
      <div className="pop absolute -right-20 bottom-36 z-20 hidden rounded-2xl bg-brand-black px-3.5 py-3 text-white shadow-[0_20px_50px_rgb(17_17_17/0.3)] sm:block [--i:8]">
        <p className="text-[0.625rem] font-semibold tracking-wide text-white/55 uppercase">Today</p>
        <p className="mt-1 font-heading text-xl leading-none font-extrabold tabular-nums">
          214 <span className="text-xs font-semibold text-brand-lime">scans</span>
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-[0.6875rem] text-white/70">
          <span className="size-1.5 rounded-full bg-brand-lime" /> 9 QR codes live
        </p>
      </div>

      {/* Phone: slight 3D tilt on large screens that straightens on hover */}
      <div className="relative w-[17.5rem] rounded-[3rem] bg-brand-black p-2.5 shadow-[0_40px_90px_rgb(17_17_17/0.28)] ring-1 ring-white/10 transition-transform duration-700 ease-(--ease-ios) lg:[transform:rotateY(-10deg)_rotateX(4deg)] lg:hover:[transform:none] motion-reduce:transform-none">
        <div className="relative overflow-hidden rounded-[2.4rem] bg-background">
          {/* Status bar */}
          <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 pt-2.5 text-[0.625rem] font-semibold text-white">
            <span>9:41</span>
            <span className="h-5 w-20 rounded-full bg-brand-black" />
            <span className="flex items-center gap-1">
              <WifiIcon className="size-3" /> 5G
            </span>
          </div>

          {/* Cover */}
          <div className="relative z-0 h-32 overflow-hidden rounded-b-[1.75rem] bg-[radial-gradient(circle_at_18%_85%,#c7f36b_0,transparent_42%),radial-gradient(circle_at_88%_18%,#9fd13f_0,transparent_38%),linear-gradient(140deg,#3a3d36,#111)]">
            <span className="absolute right-4 bottom-3 text-4xl drop-shadow-lg">☕</span>
            <span className="absolute bottom-6 left-5 text-2xl opacity-80">🌿</span>
          </div>

          <div className="relative z-10 -mt-8 flex flex-col items-center px-4 pb-3 text-center">
            <span className="grid size-15 place-items-center rounded-[1.1rem] border-[3px] border-white bg-brand-lime font-heading text-lg font-extrabold tracking-tight shadow-md">
              CC
            </span>
            <p className="mt-2 font-heading text-[1.05rem] leading-tight font-extrabold tracking-[-0.02em]">Chai Courtyard</p>
            <p className="text-[0.625rem] text-muted-foreground">Karak chai, parathas &amp; naan bites · Lahore</p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime px-2 py-0.5 text-[0.625rem] font-bold">
                <span className="size-1 rounded-full bg-brand-black" /> Open · till 11 PM
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white px-2 py-0.5 text-[0.625rem] font-bold ring-1 ring-black/5">
                <StarIcon className="size-2.5 fill-amber-400 stroke-amber-500" /> 4.7
                <span className="font-medium text-muted-foreground">· 128 ratings</span>
              </span>
            </div>

            <div className="mt-3 flex h-10 w-full items-center justify-between rounded-2xl bg-brand-black px-3.5 text-xs font-semibold text-white shadow-[0_6px_16px_rgb(17_17_17/0.2)]">
              <span className="inline-flex items-center gap-1.5">
                <UtensilsIcon className="size-3.5" /> View menu
              </span>
              <span className="grid size-6 place-items-center rounded-full bg-white/20">
                <ArrowRightIcon className="size-3" />
              </span>
            </div>

            <div className="mt-2 grid w-full grid-cols-2 gap-2 text-left">
              <div className="rounded-2xl bg-white p-2.5 ring-1 ring-black/5">
                <WifiIcon className="size-4" />
                <p className="mt-2 text-xs font-bold">Wi-Fi</p>
                <p className="text-[0.5625rem] text-muted-foreground">Tap for password</p>
              </div>
              <div className="rounded-2xl bg-white p-2.5 ring-1 ring-black/5">
                <MessageSquareHeartIcon className="size-4" />
                <p className="mt-2 text-xs font-bold">Feedback</p>
                <p className="text-[0.5625rem] text-muted-foreground">Share privately</p>
              </div>
            </div>

            <div className="mt-2 w-full rounded-2xl bg-white p-2.5 text-left ring-1 ring-black/5">
              <p className="text-[0.5625rem] font-semibold tracking-wide text-muted-foreground uppercase">Featured</p>
              <ul className="mt-1.5 space-y-1.5">
                {featured.map((f) => (
                  <li key={f.name} className="flex items-center gap-2">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-sm">{f.emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.6875rem] leading-tight font-semibold">{f.name}</span>
                      <span className="block text-[0.5625rem] text-muted-foreground">{f.note}</span>
                    </span>
                    <span className="text-[0.6875rem] font-bold tabular-nums">{f.price}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* A real moment: the Wi-Fi sheet sliding up over the page */}
          <div className="rise absolute inset-x-2 bottom-2 z-10 rounded-[1.6rem] bg-white/80 p-3 shadow-[0_-10px_30px_rgb(17_17_17/0.12)] ring-1 ring-black/5 backdrop-blur-xl [--i:10]">
            <span className="mx-auto block h-1 w-8 rounded-full bg-black/15" />
            <div className="mt-2 flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-xl bg-white shadow-sm">
                <WifiIcon className="size-4" />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-[0.5625rem] font-semibold tracking-wide text-muted-foreground uppercase">
                  Guest Wi-Fi
                </span>
                <span className="block text-xs font-bold">ChaiCourtyard-Guest</span>
              </span>
            </div>
            <div className="mt-2 flex h-8 items-center justify-center gap-1.5 rounded-xl bg-brand-black text-[0.6875rem] font-semibold text-white">
              <CopyIcon className="size-3" /> Copy password
            </div>
          </div>

          {/* Home indicator */}
          <span className="absolute bottom-1 left-1/2 z-20 h-1 w-24 -translate-x-1/2 rounded-full bg-black/25" />
        </div>
      </div>
    </div>
  )
}
