import { EyeOffIcon, SmartphoneIcon } from "lucide-react"
import { appUrl } from "@/config/env"
import { qrSvgDataUrl } from "@/lib/qr"
import { CopyLinkButton, PreviewFrame } from "./preview-frame"

/**
 * Desktop-only side panel: the live guest page in a phone frame, plus a QR code to
 * open the same page on a real phone. Only shown when the page is actually public.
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
        <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated data: URL */}
          <img src={qr} alt={`QR code for ${url}`} width={104} height={104} className="size-26 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <SmartphoneIcon className="size-4" aria-hidden /> Check it on your phone
            </p>
            <p className="text-xs break-all text-muted-foreground">{url.replace(/^https?:\/\//, "")}</p>
            <CopyLinkButton url={url} />
          </div>
        </div>
      ) : null}
    </aside>
  )
}
