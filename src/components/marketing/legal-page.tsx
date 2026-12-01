import type { ReactNode } from "react"
import { SiteFooter, SiteHeader } from "@/components/marketing/site-header"

/** Readable long-form layout for Privacy / Terms. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="safe-px flex-1">
        <article className="mx-auto max-w-2xl py-14 sm:py-20 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_li]:mt-1.5 [&_p]:mt-3 [&_p]:leading-relaxed [&_p]:text-foreground/85 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-foreground/85">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
          <p className="text-sm text-muted-foreground">Last updated {updated}</p>
          {children}
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
