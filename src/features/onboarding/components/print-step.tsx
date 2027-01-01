"use client"

import { useState } from "react"
import { ChevronLeftIcon, ChevronRightIcon, MessageSquareIcon, MinusIcon, PlusIcon, type LucideIcon } from "lucide-react"
import { maxTables, MAX_TABLES } from "../setup"
import { makeTableCodes } from "../setup-actions"
import { makeCardsPdf } from "../table-cards"
import { DockButton, QrImage, SetupShell, StepHead } from "./setup-parts"
import type { SetupData, StepNav } from "./setup-wizard"

const USUAL_TABLES = 10
const cards = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`
const pad = (n: number) => String(n).padStart(2, "0")

/** One A6 card per table, each with its own code, in a PDF to print. */
export function PrintStep({ nav, data }: { nav: StepNav; data: SetupData }) {
  const { place, tables, codes } = data
  const max = maxTables(codes, tables.map((t) => t.number))
  const last = tables.reduce((n, t) => Math.max(n, t.number), 0)
  const [count, setCount] = useState(Math.max(1, Math.min(max, MAX_TABLES, last > 1 ? last : USUAL_TABLES)))
  const [typed, setTyped] = useState<string | null>(null)
  const [card, setCard] = useState(1)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const shown = Math.min(card, count)

  function set(n: number) {
    setCount(Math.max(1, Math.min(max, n || 1)))
    setSaved(null)
    setError(null)
  }

  async function download() {
    setBusy(true)
    setError(null)
    try {
      const result = await makeTableCodes({ restaurantId: place.id, tables: count })
      if (!result.ok) return setError(result.error)
      const pdf = await makeCardsPdf(place.name, result.data!.map((t) => ({ label: `Table ${pad(t.number)}`, url: t.url })))
      const url = URL.createObjectURL(pdf)
      const link = document.createElement("a")
      link.href = url
      link.download = `${place.slug}-table-cards.pdf`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setSaved(count)
    } catch {
      setError("The PDF wasn't made. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  const share = `https://wa.me/?text=${encodeURIComponent(`${place.name}: menu and Wi-Fi ${place.pageUrl}`)}`
  const limited = codes.limit !== null && count >= max && max < MAX_TABLES
  return (
    <SetupShell
      step="print"
      done={saved ? { ...nav.done, print: true } : nav.done}
      onBack={nav.back}
      onSkip={saved ? undefined : nav.next}
      skipLabel="Later"
      dock={
        <>
          {saved ? (
            <DockButton onClick={nav.next}>Go to dashboard</DockButton>
          ) : (
            <DockButton onClick={download} busy={busy} disabled={max === 0}>
              {busy ? `Making ${cards(count)}…` : `Download ${cards(count)}`}
            </DockButton>
          )}
          <a
            href={share}
            target="_blank"
            rel="noopener"
            aria-label="Share your page link on WhatsApp"
            className="pressable grid size-13 shrink-0 place-items-center rounded-full bg-success text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            <MessageSquareIcon className="size-5" strokeWidth={2.2} aria-hidden />
          </a>
        </>
      }
    >
      <StepHead title="Put it on tables.">Print one A6 card for each.</StepHead>

      <section aria-label="Card preview" className="flex items-center justify-between gap-2 py-2">
        <Round icon={ChevronLeftIcon} label="Previous table" onClick={() => setCard(shown === 1 ? count : shown - 1)} />
        <div className="relative">
          <span aria-hidden className="absolute inset-0 rotate-6 rounded-2xl bg-brand-black" />
          <span aria-hidden className="absolute inset-0 -rotate-3 rounded-2xl bg-brand-lime" />
          <div className="relative flex aspect-[105/148] w-44 flex-col items-center overflow-hidden rounded-2xl border bg-white min-[23rem]:w-49">
            <div className="flex h-[21.7%] w-full items-center justify-center bg-brand-lime px-3">
              <p className="setup-h2 line-clamp-2 text-center text-xl break-words">{place.name}</p>
            </div>
            <p aria-live="polite" className="mt-2 text-[0.8125rem] font-semibold">
              Table {pad(shown)}
            </p>
            {/* A table without a code yet shows the page's own, which opens the same page. */}
            <QrImage
              url={tables.find((t) => t.number === shown)?.url ?? place.pageUrl}
              label={`QR code on the card for table ${shown}`}
              className="w-[76%]"
            />
            <p className="font-heading text-sm font-extrabold tracking-tight">Scan. Menu. Wi-Fi.</p>
          </div>
        </div>
        <Round icon={ChevronRightIcon} label="Next table" onClick={() => setCard(shown === count ? 1 : shown + 1)} />
      </section>

      <section className="setup-card flex items-center justify-between gap-2 p-4">
        <div className="min-w-0">
          <label htmlFor="setup-tables" className="setup-h2 block">
            Tables
          </label>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {max === 0
              ? "Your plan has no QR codes left"
              : limited
                ? `That's all ${codes.limit} codes on your plan`
                : "Each table gets its own code"}
          </p>
        </div>
        <div className="flex shrink-0 items-center rounded-full border bg-background">
          <Round plain icon={MinusIcon} label="Fewer tables" disabled={count <= 1} onClick={() => set(count - 1)} />
          <input
            id="setup-tables"
            inputMode="numeric"
            maxLength={2}
            value={typed ?? String(count)}
            onChange={(e) => {
              const text = e.target.value.replace(/\D/g, "")
              setTyped(text)
              set(Number(text))
            }}
            onBlur={() => setTyped(null)}
            className="setup-h2 h-12 w-10 bg-transparent text-center tabular-nums focus-visible:outline-2"
          />
          <Round plain icon={PlusIcon} label="More tables" disabled={count >= max} onClick={() => set(count + 1)} />
        </div>
      </section>

      {error ? (
        <p role="alert" className="text-center text-sm font-medium text-destructive">
          {error}
        </p>
      ) : (
        <p role="status" className="text-center text-muted-foreground">
          {saved ? `${cards(saved)} saved. Print ${saved === 1 ? "it" : "them"} on A6.` : busy ? "" : "Or share your page link on WhatsApp."}
        </p>
      )}
    </SetupShell>
  )
}

function Round({
  icon: Icon,
  label,
  plain = false,
  disabled,
  onClick,
}: {
  icon: LucideIcon
  label: string
  plain?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`pressable grid size-12 shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:opacity-40 ${plain ? "" : "border bg-white"}`}
    >
      <Icon className="size-5" strokeWidth={2.2} aria-hidden />
    </button>
  )
}
