"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2Icon, RefreshCwIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { CounterCode } from "@/lib/engines/loyalty"
import { counterCodeAction } from "../actions"

/** Codes live 5 minutes; a new one comes before that, and whenever the guest returns to the tab. */
const REFRESH_MS = 4.5 * 60 * 1000

/**
 * The QR the counter scans, with its 6-character code for typing. A fresh code each time:
 * a screenshot stops working after 5 minutes, and one code gives one stamp.
 */
export function LiveCode({ slug }: { slug: string }) {
  const [code, setCode] = useState<CounterCode | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const result = await counterCodeAction({ slug }).catch(() => null)
    setLoading(false)
    if (!result?.ok || !result.data) {
      setError(result && !result.ok ? result.error : "Couldn't load your code. Check your connection.")
      return
    }
    setError(null)
    setCode(result.data)
  }, [slug])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(async () => {
        await load()
        schedule()
      }, REFRESH_MS)
    }
    // First code right after mount (from a timer, like the later refreshes).
    timer = setTimeout(() => load().then(schedule), 0)
    const onVisible = () => {
      if (document.visibilityState !== "visible") return
      load().then(schedule)
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [load])

  return (
    <div className="space-y-3 text-center">
      <div className="mx-auto grid aspect-square w-full max-w-60 place-items-center rounded-2xl border bg-white p-2">
        {code ? (
          // eslint-disable-next-line @next/next/no-img-element -- data: URL generated on the server
          <img src={code.qr} alt="Your card's QR code" className="size-full" />
        ) : loading ? (
          <Loader2Icon className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Loading your code" />
        ) : null}
      </div>
      {code ? (
        <p>
          <span className="block text-xs text-muted-foreground">Or tell staff this code</span>
          <span className="font-mono text-2xl font-semibold tracking-[0.2em]">{code.code}</span>
        </p>
      ) : null}
      {error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={loading}
            onClick={() => {
              setLoading(true)
              load()
            }}
          >
            <RefreshCwIcon aria-hidden />
            Try again
          </Button>
        </div>
      ) : null}
    </div>
  )
}
