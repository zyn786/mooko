import { ExternalLinkIcon, EyeOffIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { appUrl } from "@/config/env"
import { qrSvgDataUrl } from "@/lib/qr"
import { CopyLinkButton } from "./copy-link-button"
import { PreviewFrame } from "./preview-frame"

/**
 * Desktop-only side panel: the live guest page in a (view-only) iPhone 17 frame, and below it
 * the page's QR code with Copy link and Preview. Only shown when the page is actually public.
 */
export async function LivePreview({
  slug,
  live,
  version,
  page = "",
  status,
  published,
  entitled = true,
}: {
  slug: string
  live: boolean
  version?: string
  /** Which guest page the phone shows: the profile page, or its menu. The QR always opens the profile page. */
  page?: "" | "/menu"
  /** Why the page isn't live, so the empty frame names the real reason. */
  status?: string
  published?: boolean
  entitled?: boolean
}) {
  const url = `${appUrl}/b/${slug}`
  const qr = live ? await qrSvgDataUrl(url) : null

  return (
    <aside
      aria-label="Live preview"
      className="sticky top-22 hidden w-[max(300px,calc(402px*var(--preview-scale,0.75)+20px))] shrink-0 space-y-4 self-start xl:block"
    >
      {live ? (
        <PreviewFrame slug={slug} version={version} page={page} />
      ) : (
        <div className="grid h-[calc(874px*var(--preview-scale,0.75)+20px)] place-items-center rounded-[calc(64px*var(--preview-scale,0.75))] border-2 border-dashed bg-white p-8 text-center">
          <div className="space-y-2">
            <EyeOffIcon className="mx-auto size-6 text-muted-foreground" aria-hidden />
            <p className="font-heading font-semibold">Your page isn&apos;t live yet</p>
            <p className="text-sm text-muted-foreground">{notLiveReason(status, published, entitled)}</p>
          </div>
        </div>
      )}

      {qr ? (
        <section aria-label="Share your page" className="flex items-center gap-3 rounded-2xl border bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated data: URL */}
          <img src={qr} alt={`QR code for ${url}`} width={72} height={72} className="size-18 shrink-0 rounded-xl border p-1" />
          <div className="min-w-0 flex-1">
            <p className="font-heading text-base leading-tight font-bold">Scan with your phone</p>
            <div className="mt-2 flex h-10 items-center rounded-full border bg-background pr-0.5 pl-3">
              <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground" title={url}>
                {url.replace(/^https?:\/\/(www\.)?/, "")}
              </span>
              <CopyLinkButton url={url} />
              <Button asChild variant="ghost" size="icon" className="relative size-8 rounded-full">
                <a href={`/b/${slug}`} target="_blank" rel="noopener" aria-label="Preview" title="Preview in a new tab">
                  <ExternalLinkIcon aria-hidden />
                </a>
              </Button>
            </div>
          </div>
        </section>
      ) : null}
    </aside>
  )
}

/** The one reason a page isn't public, in the order the gates apply (status, publish switch, plan). */
export function notLiveReason(status: string | undefined, published: boolean | undefined, entitled: boolean): string {
  if (status === "suspended") return "Your restaurant is suspended, so guests can't open the page. Contact Mooko support."
  if (status === "archived") return "This restaurant is archived, so guests can't open the page."
  if (status === "active" && published === false) return "Switch Publish on in Restaurant profile and the preview appears here."
  if (status === "active" && !entitled) return "Your plan has ended, so guests can't open the page. Renew it in Plan & billing."
  return "The preview appears here once Mooko approves your restaurant and you publish it."
}
