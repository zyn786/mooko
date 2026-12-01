"use client"

import { useTransition } from "react"
import Link from "next/link"
import { DownloadIcon, NfcIcon, PrinterIcon, QrCodeIcon } from "lucide-react"
import { toast } from "sonner"
import { CopyButton } from "@/components/copy-button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { updateAccessPoint } from "../actions"
import type { AccessPoint } from "../queries"

// Fixed time zone so server and browser render the same text (no hydration mismatch).
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
})

export function AccessPointCard({ restaurantId, ap }: { restaurantId: string; ap: AccessPoint }) {
  const [pending, startTransition] = useTransition()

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

  return (
    <Card className={ap.isActive ? "" : "opacity-70"}>
      <CardContent className="flex flex-col gap-5 sm:flex-row">
        {/* eslint-disable-next-line @next/next/no-img-element -- server-generated SVG data URL */}
        <img
          src={ap.qrDataUrl}
          alt={`QR code for ${ap.label}`}
          width={160}
          height={160}
          className="mx-auto size-40 shrink-0 rounded-xl border bg-white p-1 sm:mx-0"
        />
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-heading font-semibold">{ap.label}</p>
            <Badge variant="secondary">
              {ap.kind === "nfc" ? <NfcIcon aria-hidden /> : <QrCodeIcon aria-hidden />}
              {ap.kind === "nfc" ? "NFC" : "QR"}
            </Badge>
            {!ap.isActive ? <Badge variant="outline">Inactive</Badge> : null}
          </div>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{ap.scanCount.toLocaleString("en-PK")}</span>{" "}
            {ap.scanCount === 1 ? "scan" : "scans"}
            {ap.lastScannedAt ? ` · last ${dateFormat.format(new Date(ap.lastScannedAt))}` : ""}
          </p>
          <div className="flex min-w-0 gap-2">
            <code className="flex min-h-11 min-w-0 flex-1 items-center truncate rounded-lg border bg-muted px-3 text-sm">
              {ap.url}
            </code>
            <CopyButton value={ap.url} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" className="h-11 bg-white">
              <a href={`/api/qr/${ap.id}?format=png`} download>
                <DownloadIcon aria-hidden /> PNG
              </a>
            </Button>
            <Button asChild variant="outline" className="h-11 bg-white">
              <a href={`/api/qr/${ap.id}?format=svg`} download>
                <DownloadIcon aria-hidden /> SVG
              </a>
            </Button>
            {ap.kind === "qr" && ap.isActive ? (
              <Button asChild variant="outline" className="h-11 bg-white">
                <Link href={`/dashboard/qr/print?id=${ap.id}`} aria-label={`Print card for ${ap.label}`}>
                  <PrinterIcon aria-hidden /> Print
                </Link>
              </Button>
            ) : null}
            <Select
              value={ap.destination}
              disabled={pending}
              onValueChange={(v) => update({ destination: v as "profile" | "menu" })}
            >
              <SelectTrigger className="h-11 w-44 bg-white" aria-label={`${ap.label} opens`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="profile">Opens restaurant page</SelectItem>
                <SelectItem value="menu">Opens menu</SelectItem>
              </SelectContent>
            </Select>
            <label className="ml-auto flex min-h-11 items-center gap-2 text-sm">
              Active
              <Switch
                checked={ap.isActive}
                disabled={pending}
                onCheckedChange={(v) => update({ isActive: v })}
                aria-label={`${ap.label} active`}
              />
            </label>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
