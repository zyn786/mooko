import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, MailIcon, MessageCircleIcon } from "lucide-react"
import { cn } from "cn"
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP_URL } from "@/config/site"
import { Button } from "@/components/ui/button"
import { CARD, LIME_CTA, MarketingShell, OUTLINE_CTA, PageIntro } from "./blocks"

export type LegalSectionLink = { id: string; title: string }

/**
 * Privacy / Terms in the website's editorial look (MarketingShell + PageIntro): a short
 * "In short" card, an "On this page" list (sticky on desktop, a fold-out on phones, no
 * JavaScript), the sections, and a contact card. Every section heading is linkable.
 */
export function LegalPage({
  title,
  updated,
  lead,
  summary,
  sections,
  contactLabel,
  related,
  children,
}: {
  title: string
  updated: string
  lead: ReactNode
  summary: string[]
  sections: LegalSectionLink[]
  contactLabel: string
  related: { href: string; label: string }
  children: ReactNode
}) {
  const links = (
    <ol className="space-y-0.5">
      {sections.map((s) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            className="flex min-h-11 items-center rounded-full px-4 text-[15px] text-muted-foreground transition-colors hover:bg-black/[0.04] hover:text-foreground lg:min-h-10 lg:text-sm"
          >
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <MarketingShell>
      <PageIntro eyebrow="Legal" title={title}>
        <p>{lead}</p>
        <p className="mt-3 text-sm">Last updated {updated}</p>
      </PageIntro>

      <section aria-label={title} className="ed-wrap pb-16 lg:pb-24">
        <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
            <details className={cn("group lg:hidden", CARD)}>
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-5 font-semibold [&::-webkit-details-marker]:hidden">
                On this page
                <ChevronDownIcon
                  className="size-5 text-muted-foreground motion-safe:transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <div className="border-t border-black/[0.06] px-1 py-2">{links}</div>
            </details>
            <div className="hidden lg:block">
              <p className="ed-label">On this page</p>
              <div className="mt-4">{links}</div>
            </div>
          </nav>

          <article className="mt-8 max-w-[720px] min-w-0 lg:mt-0">
            <section aria-labelledby="in-short" className={cn("p-6 sm:p-8", CARD)}>
              <h2 id="in-short" className="font-heading text-2xl font-extrabold tracking-[-0.03em]">
                In short
              </h2>
              <ul className="mt-5 space-y-3.5">
                {summary.map((point) => (
                  <li key={point} className="flex gap-3 text-[16px] leading-relaxed">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand-lime" aria-hidden>
                      <CheckIcon className="size-3.5" strokeWidth={3} />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>

            <div className="text-[16px] [&_li]:leading-7 [&_li]:marker:text-brand-lime-strong [&_p]:mt-3 [&_p]:leading-7 [&_p]:text-foreground/80 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2.5 [&_ul]:pl-5 [&_ul]:text-foreground/80">
              {children}
            </div>

            <aside className={cn("mt-14 p-6 sm:p-8", CARD)}>
              <h2 className="font-heading text-2xl font-extrabold tracking-[-0.03em]">{contactLabel}</h2>
              <p className="mt-2 break-words text-muted-foreground">Write to {SUPPORT_EMAIL} or message us on WhatsApp.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className={LIME_CTA}>
                  <a href={`mailto:${SUPPORT_EMAIL}`}>
                    <MailIcon aria-hidden /> Email us
                  </a>
                </Button>
                <Button asChild size="lg" variant="outline" className={OUTLINE_CTA}>
                  <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                    <MessageCircleIcon aria-hidden /> Ask on WhatsApp
                  </a>
                </Button>
              </div>
            </aside>

            <Link
              href={related.href}
              className="mt-6 inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-4 hover:underline"
            >
              {related.label} <ArrowRightIcon className="size-4" aria-hidden />
            </Link>
          </article>
        </div>
      </section>
    </MarketingShell>
  )
}

/** One linkable section of a legal page. */
export function LegalSection({ id, title, children }: LegalSectionLink & { children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-14 scroll-mt-24">
      <h2 id={`${id}-title`} className="font-heading text-2xl font-extrabold tracking-[-0.03em] text-balance sm:text-[28px]">
        {title}
      </h2>
      {children}
    </section>
  )
}
