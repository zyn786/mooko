"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { CameraIcon, CameraOffIcon, Loader2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { parseCounterCode } from "@/lib/loyalty-code"

type Detector = { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> }
type DetectorCtor = { new (opts: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> }

/** BarcodeDetector where the browser has it (Android Chrome); jsQR everywhere else (iOS Safari, desktop). */
async function makeDecoder(): Promise<(video: HTMLVideoElement, canvas: HTMLCanvasElement) => Promise<string | null>> {
  const Native = (globalThis as { BarcodeDetector?: DetectorCtor }).BarcodeDetector
  if (Native && (await Native.getSupportedFormats?.().catch((): string[] => []))?.includes("qr_code")) {
    const detector = new Native({ formats: ["qr_code"] })
    return async (video) => (await detector.detect(video))[0]?.rawValue ?? null
  }
  const { default: jsQR } = await import("jsqr")
  return async (video, canvas) => {
    const w = video.videoWidth
    const h = video.videoHeight
    if (!w || !h) return null
    // Decode a centred square at most 640 px wide: fast enough on old phones.
    const side = Math.min(w, h)
    const size = Math.min(side, 640)
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(video, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size)
    const image = ctx.getImageData(0, 0, size, size)
    return jsQR(image.data, size, size, { inversionAttempts: "dontInvert" })?.data ?? null
  }
}

const CAMERA_ERRORS: Record<string, string> = {
  NotAllowedError: "Camera access was blocked. Allow it in the browser settings, or type the code below.",
  NotFoundError: "No camera found. Type the code below.",
  NotReadableError: "The camera is in use by another app. Close it, or type the code below.",
}

/**
 * Reads a guest's card: scan its QR with the device camera, or type the 6-character code printed
 * under it. Calls `onCode` with a valid code only. Nothing is stored; the camera stops as soon as
 * a code is read or the scanner closes.
 */
export function CardScanner({ onCode, busy }: { onCode: (code: string) => void; busy: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [scanning, setScanning] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [typed, setTyped] = useState("")
  const [typedError, setTypedError] = useState<string | null>(null)
  const onCodeRef = useRef(onCode)
  useEffect(() => {
    onCodeRef.current = onCode
  }, [onCode])

  useEffect(() => {
    if (!scanning) return
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false

    const stop = () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }

    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("no camera"), { name: "NotFoundError" })
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false })
        if (stopped) return stop()
        const video = videoRef.current
        if (!video) return stop()
        video.srcObject = stream
        await video.play()
        const decode = await makeDecoder()
        canvasRef.current ??= document.createElement("canvas")
        const loop = async () => {
          if (stopped) return
          const raw = await decode(video, canvasRef.current!).catch(() => null)
          const code = raw ? parseCounterCode(raw) : null
          if (code) {
            stop()
            setScanning(false)
            onCodeRef.current(code)
            return
          }
          timer = setTimeout(loop, 250)
        }
        loop()
      } catch (error) {
        stop()
        setScanning(false)
        const name = error instanceof Error ? error.name : ""
        setCameraError(CAMERA_ERRORS[name] ?? "The camera couldn't start. Type the code below.")
      }
    })()

    return stop
  }, [scanning])

  function submitTyped(e: FormEvent) {
    e.preventDefault()
    const code = parseCounterCode(typed)
    if (!code) {
      setTypedError("Enter the 6 letters and numbers under the guest's QR code.")
      return
    }
    setTypedError(null)
    setTyped("")
    onCode(code)
  }

  return (
    <div className="space-y-4">
      {scanning ? (
        <div className="space-y-3">
          <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl bg-brand-black">
            <video ref={videoRef} className="size-full object-cover" muted playsInline aria-label="Camera view" />
            <div className="pointer-events-none absolute inset-[15%] rounded-2xl border-2 border-brand-lime" aria-hidden />
          </div>
          <p role="status" className="text-center text-sm text-muted-foreground">
            Point the camera at the QR code on the guest&apos;s phone.
          </p>
          <Button type="button" variant="outline" className="h-12 w-full" onClick={() => setScanning(false)}>
            <CameraOffIcon aria-hidden />
            Stop camera
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Button
            type="button"
            className="h-12 w-full"
            disabled={busy}
            onClick={() => {
              setCameraError(null)
              setScanning(true)
            }}
          >
            {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : <CameraIcon aria-hidden />}
            Scan card
          </Button>
          {cameraError ? (
            <p role="alert" className="text-sm text-destructive">
              {cameraError}
            </p>
          ) : null}
        </div>
      )}

      <form onSubmit={submitTyped} className="space-y-2" noValidate>
        <Label htmlFor="card-code">Or type the code</Label>
        <div className="flex gap-2">
          <Input
            id="card-code"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={12}
            placeholder="e.g. K7M2QX"
            className="h-12 min-w-0 flex-1 font-mono tracking-widest uppercase"
            aria-invalid={typedError ? true : undefined}
            aria-describedby={typedError ? "card-code-error" : undefined}
          />
          <Button type="submit" variant="outline" className="h-12 shrink-0" disabled={busy}>
            Open
          </Button>
        </div>
        {typedError ? (
          <p id="card-code-error" className="text-sm text-destructive">
            {typedError}
          </p>
        ) : null}
      </form>
    </div>
  )
}
