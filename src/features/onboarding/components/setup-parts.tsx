"use client"

import { useMemo, type ComponentProps, type ReactNode } from "react"
import { ArrowLeftIcon, CheckIcon, Loader2Icon, type LucideIcon } from "lucide-react"
import QRCode from "qrcode"
import { cn } from "cn"
import { Logo } from "@/components/brand/logo"
import { SETUP_STEPS, type SetupStep } from "../setup"
import { qrModules } from "../table-cards-pdf"
import "./setup.css"

export const SETUP_FIELD =
  "h-14 w-full min-w-0 rounded-2xl border bg-background px-4 text-[1.0625rem] placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none aria-invalid:border-destructive"

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"

export function IconTile({ icon: Icon, lime = false }: { icon: LucideIcon; lime?: boolean }) {
  return (
    <span
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-2xl",
        lime ? "bg-brand-lime text-brand-black" : "bg-brand-black text-brand-lime",
      )}
    >
      <Icon className="size-5" strokeWidth={2.2} aria-hidden />
    </span>
  )
}

export function StepHead({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div>
      <h1 tabIndex={-1} className="setup-h1">
        {title}
      </h1>
      <p className="mt-2 text-[1.0625rem] leading-6 text-muted-foreground">{children}</p>
    </div>
  )
}

export function Chip({ on, className, ...props }: ComponentProps<"button"> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        "pressable h-12 rounded-full px-2 text-[0.9375rem] font-semibold",
        on ? "bg-brand-black text-white" : "border bg-background",
        FOCUS,
        className,
      )}
      {...props}
    />
  )
}

export function FieldError({ id, children }: { id: string; children: string | null | undefined }) {
  return children ? (
    <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-destructive">
      {children}
    </p>
  ) : null
}

const STICKERS = {
  lime: "bg-brand-lime text-brand-black",
  white: "bg-white text-brand-black",
  line: "border-2 border-white/50 text-white",
}

/** A tilted label on the black stage. */
export function Sticker({
  icon: Icon,
  look,
  tilt,
  order,
  className,
  children,
}: {
  icon: LucideIcon
  look: keyof typeof STICKERS
  tilt: number
  order: number
  className: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        "setup-pop absolute inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.9375rem] font-semibold whitespace-nowrap",
        STICKERS[look],
        className,
      )}
      style={{ rotate: `${tilt}deg`, animationDelay: `${80 + order * 60}ms` }}
    >
      <Icon className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
      {children}
    </span>
  )
}

/** The code as shapes, with the quiet edge cameras need. */
export function QrImage({ url, label, className }: { url: string; label: string; className?: string }) {
  const { size, path } = useMemo(() => {
    const rows = qrModules(QRCode.create(url, { errorCorrectionLevel: "M" }).modules)
    const path = rows.map((row, y) => row.map((dark, x) => (dark ? `M${x + 4} ${y + 4}h1v1h-1z` : "")).join("")).join("")
    return { size: rows.length + 8, path }
  }, [url])
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} shapeRendering="crispEdges" role="img" aria-label={label}>
      <path d={`M0 0h${size}v${size}H0z`} fill="#fff" />
      <path d={path} fill="#111" />
    </svg>
  )
}

/** The main button of the dock. */
export function DockButton({
  tone = "lime",
  busy = false,
  children,
  ...props
}: ComponentProps<"button"> & { tone?: "lime" | "white"; busy?: boolean }) {
  return (
    <button type="button" {...props} disabled={props.disabled || busy} className={dockButton(tone)}>
      {busy ? <Loader2Icon className="size-5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
      <span className="truncate">{children}</span>
    </button>
  )
}

export const dockButton = (tone: "lime" | "white" = "lime") =>
  cn(
    "pressable flex h-13 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-4 text-[1.0625rem] font-semibold disabled:opacity-50",
    tone === "lime" ? "bg-brand-lime text-brand-black" : "bg-white",
    FOCUS,
  )

/** Frame of every step: logo, back and skip, where you are, and the floating bar with the main button. */
export function SetupShell({
  step,
  done,
  onBack,
  onSkip,
  skipLabel = "Skip",
  dock,
  children,
}: {
  step: SetupStep
  done: Partial<Record<SetupStep, boolean>>
  onBack?: () => void
  onSkip?: () => void
  skipLabel?: string
  dock?: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <div className="safe-pt mx-auto min-h-dvh w-full max-w-[26.875rem] px-5 pb-32">
        <header className="flex h-12 items-center gap-2">
          {onBack ? (
            <button
              type="button"
              aria-label="Back"
              onClick={onBack}
              className={cn("pressable grid size-12 shrink-0 place-items-center rounded-full border bg-white", FOCUS)}
            >
              <ArrowLeftIcon className="size-5" strokeWidth={2.2} aria-hidden />
            </button>
          ) : null}
          <span className="text-[1.75rem] leading-none">
            <Logo still eager />
          </span>
          {onSkip ? (
            <button
              type="button"
              onClick={onSkip}
              className={cn("pressable ml-auto h-12 rounded-full px-4 font-semibold text-muted-foreground hover:text-foreground", FOCUS)}
            >
              {skipLabel}
            </button>
          ) : null}
        </header>
        {step === "welcome" ? null : (
          <ol aria-label="Setup progress" className="mt-3 flex gap-1.5 max-[22.5rem]:gap-1">
            {SETUP_STEPS.map((s, i) => {
              const current = s.key === step
              const ticked = done[s.key]
              return (
                <li
                  key={s.key}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "flex h-8 items-center justify-center rounded-full text-sm font-semibold",
                    current
                      ? "min-w-0 flex-1 gap-1.5 bg-brand-black px-2 text-white"
                      : cn("w-8 shrink-0 max-[22.5rem]:w-7", ticked ? "bg-brand-lime" : "border bg-white text-muted-foreground"),
                  )}
                >
                  {ticked ? (
                    <CheckIcon className={cn("setup-pop size-4 shrink-0", current && "text-brand-lime max-[22.5rem]:hidden")} strokeWidth={2.6} aria-hidden />
                  ) : current ? null : (
                    <span aria-hidden>{i + 1}</span>
                  )}
                  <span className={current ? "truncate" : "sr-only"}>{s.label}</span>
                  <span className="sr-only">{ticked ? " (done)" : current ? "" : " (not done)"}</span>
                </li>
              )
            })}
          </ol>
        )}
        <main key={step} className="setup-enter flex flex-col gap-4 pt-6">
          {children}
        </main>
      </div>
      {dock ? (
        <>
          <div aria-hidden className="setup-fade pointer-events-none fixed inset-x-0 bottom-0 z-10 h-28" />
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20">
            <div className="relative mx-auto max-w-[26.875rem]">
              <div className="setup-dock pointer-events-auto absolute inset-x-3 flex gap-1.5 rounded-full bg-white p-1.5">{dock}</div>
            </div>
          </div>
        </>
      ) : null}
    </>
  )
}
