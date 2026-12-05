"use client"

import { useTransition } from "react"
import Link from "next/link"
import { BookOpenIcon, DownloadIcon, NfcIcon, PrinterIcon, QrCodeIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { CopyButton } from "@/components/copy-button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { deleteAccessPoint, updateAccessPoint } from "../actions"
import type { AccessPoint } from "../queries"

// Fixed time zone so server and browser render the same text (no hydration mismatch).
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
})

export function AccessPointCard({
  restaurantId,
  ap,
  weekScans,
}: {
  restaurantId: string
  ap: AccessPoint
  /** Scans in the last 7 days; null when unknown (outside the top-20 summary). */
  weekScans: number | null
}) {
  const [pending, startTransition] = useTransition()
  const nfc = ap.kind === "nfc"

  function update(patch: Partial<{ destination: "profile" | "menu"; isActive: boolean }>) {
    startTransition(async () => {
      const result = await updateAccessPoint({
        restaurantId,
        id: ap.id,
        label: ap.label,
        destination: patch.destination ?? ap.destination,
        isActive: patch.isActive ?? ap.isActive,
      })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteAccessPoint({ restaurantId, id: ap.id })
      if (result.ok) toast.success(result.message ?? "Removed.")
      else toast.error(result.error)
    })
  }

  return (
    <article
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05] transition-opacity",
        !ap.isActive && "opacity-75",
      )}
    >
      {/* Code preview: a table-tent style tile */}
      <div className="relative bg-[radial-gradient(90%_90%_at_50%_0%,rgb(199_243_107/0.28),transparent_70%)] px-4 pt-3 pb-4 sm:pt-4 sm:pb-5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
              nfc ? "bg-brand-black text-brand-lime" : "bg-white text-brand-black ring-1 ring-black/10",
            )}
          >
            {nfc ? <NfcIcon className="size-3.5" aria-hidden /> : <QrCodeIcon className="size-3.5" aria-hidden />}
            {nfc ? "NFC" : "QR"}
          </span>
          <label className="flex min-h-11 items-center gap-2 text-xs font-medium text-muted-foreground">
            {ap.isActive ? "Active" : "Off"}
            <Switch
              checked={ap.isActive}
              disabled={pending}
              onCheckedChange={(v) => update({ isActive: v })}
              aria-label={`${ap.label} active`}
            />
          </label>
        </div>
        {nfc ? (
          // NFC: show the tag itself, not a QR, so it's obvious what to do with it.
          <div className="mx-auto mt-1 flex w-fit flex-col items-center">
            <span className="relative grid size-24 place-items-center rounded-full bg-brand-black sm:size-34 shadow-[0_14px_30px_-12px_rgb(0_0_0/0.45)]">
              <span aria-hidden className="absolute inset-3 rounded-full border border-dashed border-white/20" />
              <span className="grid size-12 place-items-center rounded-full bg-brand-lime text-brand-black sm:size-16">
                <NfcIcon className="size-6 sm:size-8" aria-hidden />
              </span>
            </span>
            <span className="mt-3 text-xs font-medium text-muted-foreground">Write this link to an NFC sticker</span>
          </div>
        ) : (
          <div className="mx-auto mt-1 w-fit rounded-2xl bg-white p-2.5 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.25)] ring-1 ring-black/[0.06]">
            {/* eslint-disable-next-line @next/next/no-img-element -- server-generated SVG data URL */}
            <img src={ap.qrDataUrl} alt={`QR code for ${ap.label}`} width={136} height={136} className="size-28 sm:size-34" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 border-t border-black/[0.05] p-4 sm:gap-4">
        <div>
          <h3 className="font-heading text-lg font-bold break-words">{ap.label}</h3>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-muted/60 px-3 py-2">
              <dt className="text-xs text-muted-foreground">This week</dt>
              <dd className="font-heading text-lg font-bold tabular-nums">
                {weekScans === null ? "—" : weekScans.toLocaleString("en-PK")}
              </dd>
            </div>
            <div className="rounded-xl bg-muted/60 px-3 py-2">
              <dt className="text-xs text-muted-foreground">All time</dt>
              <dd className="font-heading text-lg font-bold tabular-nums">
                {ap.scanCount.toLocaleString("en-PK")}{" "}
                <span className="text-xs font-medium text-muted-foreground">{ap.scanCount === 1 ? "scan" : "scans"}</span>
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">
            {ap.lastScannedAt ? `Last scan ${dateFormat.format(new Date(ap.lastScannedAt))}` : "Not scanned yet"}
          </p>
        </div>

        <div className="flex min-w-0 gap-2">
          <code className="flex min-h-11 min-w-0 flex-1 items-center truncate rounded-xl bg-muted px-3 font-mono text-xs">
            {ap.url}
          </code>
          <CopyButton value={ap.url} />
        </div>

        <Select value={ap.destination} disabled={pending} onValueChange={(v) => update({ destination: v as "profile" | "menu" })}>
          <SelectTrigger className="h-11 w-full bg-white" aria-label={`${ap.label} opens`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="profile">Opens restaurant page</SelectItem>
            <SelectItem value="menu">Opens menu</SelectItem>
          </SelectContent>
        </Select>

        {nfc ? (
          <div className="mt-auto space-y-2">
            <Button asChild variant="outline" className="h-11 w-full bg-white">
              <a href="#nfc-heading">
                <BookOpenIcon aria-hidden /> How to write a tag
              </a>
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              No NFC phone handy? QR backup:{" "}
              <a
                href={`/api/qr/${ap.id}?format=png`}
                download
                className="font-medium text-foreground underline underline-offset-2"
              >
                PNG
              </a>{" "}
              ·{" "}
              <a
                href={`/api/qr/${ap.id}?format=svg`}
                download
                className="font-medium text-foreground underline underline-offset-2"
              >
                SVG
              </a>
            </p>
          </div>
        ) : (
          <div className={cn("mt-auto grid gap-2", ap.isActive ? "grid-cols-3" : "grid-cols-2")}>
            <Button asChild variant="outline" className="h-11 bg-white px-2">
              <a href={`/api/qr/${ap.id}?format=png`} download>
                <DownloadIcon aria-hidden /> PNG
              </a>
            </Button>
            <Button asChild variant="outline" className="h-11 bg-white px-2">
              <a href={`/api/qr/${ap.id}?format=svg`} download>
                <DownloadIcon aria-hidden /> SVG
              </a>
            </Button>
            {ap.isActive ? (
              <Button asChild className="h-11 px-2">
                <Link href={`/dashboard/qr/print?id=${ap.id}`} aria-label={`Print card for ${ap.label}`}>
                  <PrinterIcon aria-hidden /> Print
                </Link>
              </Button>
            ) : null}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <span className="text-xs text-muted-foreground">
            {ap.isActive ? "Not needed any more?" : "Turned off. Remove it for good?"}
          </span>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                className="h-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={pending}
                aria-label={`Remove ${ap.label}`}
              >
                <Trash2Icon aria-hidden /> Remove
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {ap.label}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This can&apos;t be undone. {nfc ? "Tags" : "Printed codes"} with this link stop working and show &ldquo;code not
                  active&rdquo;. Its {ap.scanCount.toLocaleString("en-PK")} past{" "}
                  {ap.scanCount === 1 ? "scan stays" : "scans stay"} in your analytics. To pause it instead, turn it off.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={remove}>
                  Remove {nfc ? "tag" : "code"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </article>
  )
}
