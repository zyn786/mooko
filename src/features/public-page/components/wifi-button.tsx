"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon, Loader2Icon, WifiIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { ActionTile } from "./action-tile"

type WifiInfo = { ssid: string; security: string; password: string | null }

export function WifiButton({ restaurantId }: { restaurantId: string }) {
  const [info, setInfo] = useState<WifiInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState<"ssid" | "password" | null>(null)

  async function load() {
    if (info || loading) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/wifi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId }),
        cache: "no-store",
      })
      const body = (await res.json()) as WifiInfo & { error?: string }
      if (!res.ok) throw new Error(body.error ?? "Wi-Fi details are unavailable right now.")
      setInfo(body)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wi-Fi details are unavailable right now.")
    } finally {
      setLoading(false)
    }
  }

  async function copy(value: string, which: "ssid" | "password") {
    await navigator.clipboard.writeText(value)
    setCopied(which)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <Sheet onOpenChange={(open) => open && void load()}>
      <SheetTrigger asChild>
        <ActionTile icon={<WifiIcon aria-hidden />} label="Wi-Fi" />
      </SheetTrigger>
      <SheetContent side="bottom" className="safe-pb mx-auto max-w-xl rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>Connect to Wi-Fi</SheetTitle>
          <SheetDescription>Open your phone&apos;s Wi-Fi settings and join this network.</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 px-4 pb-6">
          {loading ? (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" aria-hidden /> Loading…
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          ) : null}
          {info ? (
            <>
              <CopyRow label="Network" value={info.ssid} copied={copied === "ssid"} onCopy={() => copy(info.ssid, "ssid")} />
              {info.password ? (
                <CopyRow
                  label="Password"
                  value={info.password}
                  copied={copied === "password"}
                  onCopy={() => copy(info.password!, "password")}
                  mono
                />
              ) : (
                <p className="rounded-xl bg-muted p-4 text-sm">This network has no password.</p>
              )}
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function CopyRow({
  label,
  value,
  copied,
  onCopy,
  mono,
}: {
  label: string
  value: string
  copied: boolean
  onCopy: () => void
  mono?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border bg-white p-4">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={mono ? "font-mono text-lg break-all" : "text-lg font-semibold break-all"}>{value}</p>
      </div>
      <Button type="button" variant="outline" className="h-11 shrink-0" onClick={onCopy}>
        {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  )
}
