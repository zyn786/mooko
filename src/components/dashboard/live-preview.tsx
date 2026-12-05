import { ExternalLinkIcon, EyeOffIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { appUrl } from "@/config/env"
import { qrSvgDataUrl } from "@/lib/qr"
import { CopyLinkButton } from "./copy-link-button"
import { PreviewFrame } from "./preview-frame"

/**
 * Desktop-only side panel: the live guest page in a (view-only) phone frame, and below it
 * the page's QR code with Copy link and Preview. Only shown when the page is actually public.
 */
export async function LivePreview({ slug, live, version }: { slug: string; live: boolean; version?: string }) {
  const url = `${appUrl}/b/${slug}`
  const qr = live ? await qrSvgDataUrl(url) : null

  return (
    <aside aria-label="Live preview" className="sticky top-10 hidden w-[340px] shrink-0 space-y-4 self-start xl:block">
      {live ? (
        <PreviewFrame slug={slug} version={version} />
      ) : (
        <div className="grid h-[clamp(440px,calc(100dvh-17rem),660px)] place-items-center rounded-[46px] border-2 border-dashed bg-white p-8 text-center">
          <div className="space-y-2">
            <EyeOffIcon className="mx-auto size-6 text-muted-foreground" aria-hidden />
            <p className="font-heading font-semibold">Your page isn&apos;t live yet</p>
            <p className="text-sm text-muted-foreground">
              The preview appears here once Mooko approves your restaurant and you publish it.
            </p>
          </div>
        </div>
      )}

      {qr ? (
        <section aria-label="Your page link" className="mt-5 flex items-center gap-3 rounded-2xl border bg-white p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated data: URL */}
          <img src={qr} alt={`QR code for ${url}`} width={64} height={64} className="size-16 shrink-0 rounded-lg border p-1" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Open on your phone</p>
            <p className="truncate text-xs text-muted-foreground" title={url}>
              {url.replace(/^https?:\/\/(www\.)?/, "")}
            </p>
          </div>
          <div className="flex shrink-0 gap-1">
            <CopyLinkButton url={url} />
            <Button asChild variant="outline" size="icon" className="size-9 rounded-lg bg-white">
              <a href={`/b/${slug}`} target="_blank" rel="noopener" aria-label="Preview" title="Preview in a new tab">
                <ExternalLinkIcon aria-hidden />
              </a>
            </Button>
          </div>
        </section>
      ) : null}
    </aside>
  )
}
