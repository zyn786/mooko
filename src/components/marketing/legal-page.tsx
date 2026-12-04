import type { ReactNode } from "react"
import { Container } from "@/components/layout"
import { MarketingShell } from "@/components/marketing/blocks"

/** Readable long-form layout for Privacy / Terms: 65–75 characters per line. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <MarketingShell>
      <Container
        as="article"
        size="prose"
        className="py-8 md:py-12 lg:py-16 [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-h2 [&_h2]:font-bold md:[&_h2]:mt-12 [&_li]:mt-2 [&_p]:mt-3 [&_p]:text-foreground/85 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-foreground/85"
      >
        <h1 className="text-h1 font-extrabold">{title}</h1>
        <p className="text-sm text-muted-foreground">Last updated {updated}</p>
        {children}
      </Container>
    </MarketingShell>
  )
}
