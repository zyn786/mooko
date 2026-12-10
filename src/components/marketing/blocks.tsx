import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowRightIcon, MessageCircleIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { SUPPORT_WHATSAPP_URL, TAGLINE } from "@/config/site"
import { ContactSheet } from "./contact-sheet"
import { UpdatesSheet } from "./updates-sheet"
import { RevealOnce } from "./reveal-once"
import { SiteFooter, SiteHeader } from "./site-header"
import "./editorial.css"

/*
 * Marketing look (owner brief 2026-12-10, Direction B: editorial). Home page styles live in
 * editorial.css; these helpers are shared with /pricing.
 */

/** White card: 1px ring (black 6%) + soft shadow. */
export const CARD =
  "rounded-[28px] bg-white ring-1 ring-black/[0.06] shadow-[0_12px_32px_-16px_rgb(17_17_17/0.12)] max-sm:rounded-[22px]"

/** Main CTA: the one lime button per screen. */
export const LIME_CTA = "h-12 rounded-full bg-brand-lime px-7 text-base text-brand-black hover:bg-brand-lime-strong"
export const OUTLINE_CTA = "h-12 rounded-full bg-white px-7 text-base"

/** Section eyebrow (same look as the home page's `.ed-label`). */
export const EYEBROW = "ed-label"

/** Header, footer, contact panel (opens on #contact) and the scroll reveal for every marketing page. */
export function MarketingShell({ children, after }: { children: ReactNode; after?: ReactNode }) {
  return (
    <div className="ed flex min-h-dvh flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <ContactSheet />
      <UpdatesSheet />
      <RevealOnce />
      {after}
    </div>
  )
}

export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <section className="ed-wrap">
      <div className="mx-auto max-w-3xl pt-14 pb-10 text-center sm:pt-20">
        <p className={cn("ed-up", EYEBROW)}>{eyebrow}</p>
        <h1 className="ed-up ed-h2 mt-4 [--d:.08s] sm:text-[64px]">{title}</h1>
        {children ? (
          <div className="ed-up mx-auto mt-5 max-w-2xl text-lg text-pretty text-muted-foreground [--d:.16s]">{children}</div>
        ) : null}
      </div>
    </section>
  )
}

/** /pricing closing band: a white card with the main CTA and WhatsApp. */
export function CtaBand() {
  return (
    <section className="ed-wrap pb-16 lg:pb-24">
      <div className={cn("reveal-once px-6 py-12 text-center sm:px-12", CARD)}>
        <h2 className="text-3xl font-extrabold text-balance sm:text-4xl">{TAGLINE}</h2>
        <p className="mx-auto mt-3 max-w-xl text-lg text-muted-foreground">30-day free trial, no credit card.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className={LIME_CTA}>
            <Link href="/register">
              Register your restaurant <ArrowRightIcon aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className={OUTLINE_CTA}>
            <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              <MessageCircleIcon aria-hidden /> Ask on WhatsApp
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}
