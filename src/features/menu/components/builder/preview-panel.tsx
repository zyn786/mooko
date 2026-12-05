"use client"

import { ExternalLinkIcon, EyeOffIcon } from "lucide-react"
import { CopyLinkButton } from "@/components/dashboard/copy-link-button"
import { PreviewFrame } from "@/components/dashboard/preview-frame"
import { Button } from "@/components/ui/button"

export type PreviewInfo = {
  slug: string
  /** Public page is approved and published. */
  live: boolean
  /** Guest menu page exists (menu section switched on); otherwise the profile page is shown. */
  menuPage: boolean
  /** Changes on every menu change, so the frame reloads after each save. */
  version: string
  url: string
  /** QR data URL for `url`, generated on the server; null when not live. */
  qr: string | null
}

/** The live guest menu in an iPhone frame, plus the QR + link card. */
export function PreviewPanel({
  info,
  focusItemId,
  maxWidth,
  reserved,
}: {
  info: PreviewInfo
  focusItemId?: string
  maxWidth?: number
  reserved?: number
}) {
  return (
    <div className="space-y-4">
      {info.live ? (
        <PreviewFrame
          slug={info.slug}
          version={info.version}
          page={info.menuPage ? "/menu" : ""}
          focusId={focusItemId && info.menuPage ? `item-${focusItemId}` : undefined}
          maxWidth={maxWidth}
          reserved={reserved}
        />
      ) : (
        <div className="grid min-h-80 place-items-center rounded-3xl border-2 border-dashed bg-white p-8 text-center">
          <div className="space-y-2">
            <EyeOffIcon className="mx-auto size-6 text-muted-foreground" aria-hidden />
            <p className="font-heading font-semibold">Your page isn&apos;t live yet</p>
            <p className="text-sm text-muted-foreground">
              The preview appears here once your restaurant is approved and published.
            </p>
          </div>
        </div>
      )}
      {info.qr ? <ShareCard info={info} /> : null}
    </div>
  )
}

function ShareCard({ info }: { info: PreviewInfo }) {
  return (
    <section aria-label="Share your page" className="mx-auto flex max-w-sm items-center gap-3 rounded-2xl border bg-white p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- generated data: URL */}
      <img src={info.qr!} alt={`QR code for ${info.url}`} width={72} height={72} className="size-18 shrink-0 rounded-xl border p-1" />
      <div className="min-w-0 flex-1">
        <p className="font-heading text-base leading-tight font-bold">Scan with your phone</p>
        <div className="mt-2 flex h-10 items-center rounded-full border bg-background pr-0.5 pl-3">
          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground" title={info.url}>
            {info.url.replace(/^https?:\/\/(www\.)?/, "")}
          </span>
          <CopyLinkButton url={info.url} />
          <Button asChild variant="ghost" size="icon" className="relative size-8 rounded-full">
            <a href={`/b/${info.slug}`} target="_blank" rel="noopener" aria-label="Open your page" title="Open in a new tab">
              <ExternalLinkIcon aria-hidden />
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}
