"use client"

import { useEffect, useRef, useState } from "react"
import { DownloadIcon, Loader2Icon, Share2Icon } from "lucide-react"
import { cn } from "cn"
import { GuestSheet } from "@/features/public-page/components/guest-sheet"
import { guestToast } from "@/features/public-page/guest-toast"
import { drawSharePicture, LOOKS, type Look, type SharePicture } from "../share-picture"

export type ShareData = Omit<SharePicture, "fonts" | "link"> & { slug: string }

const canShare = (file: File) => {
  try {
    return !!navigator.canShare?.({ files: [file] })
  } catch {
    return false
  }
}

/** The guest's card as a picture for stories and status: pick a colour, then share or save it. */
export function ShareCardSheet({ data, onClose }: { data: ShareData | null; onClose: () => void }) {
  return (
    <GuestSheet open={data !== null} onOpenChange={(o) => !o && onClose()} title="Share my card">
      {data ? <ShareCard data={data} onDone={onClose} /> : null}
    </GuestSheet>
  )
}

function ShareCard({ data, onDone }: { data: ShareData; onDone: () => void }) {
  const [look, setLook] = useState<Look>("black")
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null)
  const [failed, setFailed] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let stale = false
    let url: string | null = null
    const { slug, ...rest } = data
    const font = (el: Element) => getComputedStyle(el).fontFamily
    drawSharePicture(
      { ...rest, link: `${location.host}/b/${slug}`, fonts: { heading: font(title.current!), body: font(document.body) } },
      look,
    ).then(
      (file) => {
        if (stale) return // The guest already picked another colour.
        url = URL.createObjectURL(file)
        setPicture({ file, url })
        setFailed(false)
      },
      () => !stale && setFailed(true),
    )
    return () => {
      stale = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [data, look])

  const save = () => {
    if (!picture) return
    Object.assign(document.createElement("a"), { href: picture.url, download: picture.file.name }).click()
  }
  const share = async () => {
    if (!picture) return
    try {
      await navigator.share({ files: [picture.file] })
      onDone()
    } catch (e) {
      // AbortError: the guest closed the share menu.
      if (!(e instanceof Error) || e.name !== "AbortError") guestToast("Couldn’t open sharing. Save the picture instead")
    }
  }
  const direct = picture ? canShare(picture.file) : false

  return (
    <div className="grid gap-4 p-5 pt-7 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="pr-14">
        <h2 ref={title} className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight">
          Share my card
        </h2>
        <p className="mt-0.5 text-[0.9375rem] text-muted-foreground">Sized for stories and status. Your code isn&apos;t on it.</p>
      </div>
      <div className="mx-auto grid aspect-[9/16] h-[44dvh] place-items-center overflow-hidden rounded-2xl border bg-muted">
        {failed ? (
          <p role="alert" className="p-4 text-center text-sm text-muted-foreground">
            This browser couldn&apos;t make the picture.
          </p>
        ) : picture ? (
          // eslint-disable-next-line @next/next/no-img-element -- made on this phone
          <img
            src={picture.url}
            alt={`${data.stamps} of ${data.total} stamps collected at ${data.restaurant}`}
            className="size-full object-contain"
          />
        ) : (
          <Loader2Icon className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Making your picture" />
        )}
      </div>
      <div role="group" aria-label="Background" className="flex justify-center gap-4">
        {(Object.keys(LOOKS) as Look[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={look === id}
            aria-label={LOOKS[id].name}
            onClick={() => setLook(id)}
            style={{ background: LOOKS[id].bg }}
            className={cn("pressable size-11 rounded-full border-2 border-input", look === id && "ring-2 ring-foreground ring-offset-2")}
          />
        ))}
      </div>
      <div className="grid gap-2">
        {direct ? (
          <button
            type="button"
            onClick={() => void share()}
            className="pressable inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-lime font-semibold text-brand-black"
          >
            <Share2Icon className="size-5" aria-hidden />
            Share
          </button>
        ) : null}
        <button
          type="button"
          disabled={!picture}
          onClick={save}
          className={cn(
            "pressable inline-flex h-12 items-center justify-center gap-2 rounded-full font-semibold disabled:opacity-60",
            direct ? "border border-input" : "bg-brand-lime text-brand-black",
          )}
        >
          <DownloadIcon className="size-5" aria-hidden />
          Save picture
        </button>
      </div>
    </div>
  )
}
