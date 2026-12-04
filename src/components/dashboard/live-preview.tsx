import { EyeOffIcon } from "lucide-react"
import { appUrl } from "@/config/env"
import { qrSvgDataUrl } from "@/lib/qr"
import { PreviewFrame, ShareCard, type PreviewPage } from "./preview-frame"
import { PreviewSheet } from "./preview-sheet"

/**
 * Height kept free around the phone in the desktop panel: top offset (96) + gap (16) + share card (~122) + room for the page's bottom padding (48) + 8px slack, so the whole
 * panel always fits on screen and never has to scroll.
 */
const DESKTOP_RESERVE = 296

/**
 * Desktop side panel (1280px and up): the live guest page in a phone frame, plus a QR code to
 * open the same page on a real phone. `top-24` equals the panel's natural position (64px top bar
 * + 32px page padding), so it pins without a jump.
 */
type Props = { slug: string; live: boolean; version?: string; page?: PreviewPage }

const pageUrl = (slug: string, page: PreviewPage) => `${appUrl}/b/${slug}${page === "menu" ? "/menu" : ""}`

export async function LivePreview({ slug, live, version, page = "home" }: Props) {
  const url = pageUrl(slug, page)
  const qr = live ? await qrSvgDataUrl(url, { margin: 4 }) : null

  return (
    <aside aria-label="Live preview" className="sticky top-24 hidden w-[340px] shrink-0 self-start xl:block">
      <div className="flex flex-col gap-4">
        {live ? (
          <PreviewFrame slug={slug} version={version} reserve={DESKTOP_RESERVE} page={page} />
        ) : (
          <div className="grid h-[clamp(280px,calc(100dvh-11rem),660px)] place-items-center rounded-[46px] border-2 border-dashed bg-white p-8 text-center">
            <div className="space-y-2">
              <EyeOffIcon className="mx-auto size-6 text-muted-foreground" aria-hidden />
              <p className="font-heading font-semibold">Your page isn&apos;t live yet</p>
              <p className="text-sm text-muted-foreground">
                The preview appears here once Mooko approves your restaurant and you publish it.
              </p>
            </div>
          </div>
        )}
        {qr ? <ShareCard url={url} qrDataUrl={qr} fileName={`mooko-${slug}-qr.png`} /> : null}
      </div>
    </aside>
  )
}

/** Below 1280px: a "Preview" button (for the page header) that opens the preview in a bottom sheet. */
export async function LivePreviewButton({ slug, live, version, page = "home" }: Props) {
  if (!live) return null
  const url = pageUrl(slug, page)
  const qr = await qrSvgDataUrl(url, { margin: 4 })
  return <PreviewSheet slug={slug} version={version} url={url} qrDataUrl={qr} page={page} />
}
