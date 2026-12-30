"use client"

import { useEffect, useState, useTransition } from "react"
import { CircleCheckIcon, Loader2Icon, MessageCircleIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { startVerificationAction, verificationStatusAction } from "../actions"

type Pending = { requestId: string; code: string; link: string; expiresAt: string }

const POLL_MS = 3000

/**
 * The guest sends a prefilled code to Mooko's WhatsApp number; Meta's webhook confirms it and this
 * view polls until it does. Mooko never messages back. `whatsapp` is null for a verified guest whose
 * number WhatsApp hides.
 */
export function WhatsAppVerify({ verified, whatsapp }: { verified: boolean; whatsapp: string | null }) {
  const [pending, startTransition] = useTransition()
  const [request, setRequest] = useState<Pending | null>(null)
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    if (!request || expired) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    const poll = async () => {
      if (stopped) return
      if (Date.parse(request.expiresAt) <= Date.now()) {
        setExpired(true)
        return
      }
      const result = await verificationStatusAction({ requestId: request.requestId }).catch(() => null)
      if (stopped) return
      if (result?.ok && result.data === "verified") {
        toast.success("WhatsApp verified.")
        setRequest(null)
        return
      }
      if (result?.ok && (result.data === "expired" || result.data === "cancelled" || result.data === "not_found")) {
        setExpired(true)
        return
      }
      timer = setTimeout(poll, POLL_MS)
    }
    timer = setTimeout(poll, POLL_MS)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [request, expired])

  function start() {
    startTransition(async () => {
      const result = await startVerificationAction()
      if (!result.ok || !result.data) {
        toast.error(result.ok ? "Please try again." : result.error)
        return
      }
      setExpired(false)
      setRequest(result.data)
    })
  }

  if (verified) {
    return (
      <p className="flex items-center gap-2 text-sm">
        <CircleCheckIcon className="size-5 shrink-0 text-emerald-600" aria-hidden />
        <span>
          <span className="font-medium">{whatsapp ?? "WhatsApp"}</span>{" "}
          <span className="text-muted-foreground">verified</span>
        </span>
      </p>
    )
  }

  if (request && !expired) {
    const until = new Date(request.expiresAt).toLocaleTimeString("en-PK", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Karachi",
    })
    return (
      <div className="space-y-4">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>Open WhatsApp with the button below.</li>
          <li>Send the message as it is. Your code is in it.</li>
          <li>Come back here. This page updates by itself.</li>
        </ol>
        <p className="rounded-xl bg-muted px-4 py-3 text-center">
          <span className="block text-xs text-muted-foreground">Your code</span>
          <span className="font-mono text-2xl font-semibold tracking-[0.2em]">{request.code}</span>
        </p>
        <a
          href={request.link}
          target="_blank"
          rel="noopener noreferrer"
          className="pressable inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-black px-5 font-semibold text-white sm:w-auto"
        >
          <MessageCircleIcon className="size-5" aria-hidden />
          Open WhatsApp
        </a>
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
          Waiting for your message. The code works until {until}.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {expired
          ? "That code expired before we got your message. Get a new one."
          : "Confirm your number by sending us one WhatsApp message. We never message you back."}
      </p>
      <Button className="h-12 w-full sm:w-auto" disabled={pending} onClick={start}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <MessageCircleIcon aria-hidden />}
        {expired ? "Get a new code" : "Verify on WhatsApp"}
      </Button>
    </div>
  )
}
