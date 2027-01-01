"use client"

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react"
import Link from "next/link"
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronRightIcon,
  EyeIcon,
  GiftIcon,
  Loader2Icon,
  PrinterIcon,
  QrCodeIcon,
  StarIcon,
  StoreIcon,
  UsersIcon,
  UtensilsIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { GREET } from "@/components/mascot/engine"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { saveStampCardAction } from "@/features/loyalty/actions"
import type { ActionResult } from "@/lib/action-result"
import { saveReviewLink } from "../setup-actions"
import type { SetupItem, SetupItemKey } from "../setup"
import { FieldError, IconTile, SETUP_FIELD } from "./setup-parts"

const ICONS: Record<SetupItemKey, LucideIcon> = {
  place: StoreIcon,
  menu: UtensilsIcon,
  wifi: WifiIcon,
  scan: QrCodeIcon,
  print: PrinterIcon,
  publish: EyeIcon,
  reviews: StarIcon,
  team: UsersIcon,
  loyalty: GiftIcon,
}

const VISITS = 6

/** The two things that are one field each, filled in right in the list. */
const FORMS: Partial<
  Record<SetupItemKey, { label: string; placeholder: string; type: string; max: number; save: (id: string, value: string) => Promise<ActionResult> }>
> = {
  reviews: {
    label: "Google review link",
    placeholder: "https://g.page/r/…/review",
    type: "url",
    max: 2048,
    save: (restaurantId, url) => saveReviewLink({ restaurantId, url }),
  },
  loyalty: {
    label: `Reward after ${VISITS} visits`,
    placeholder: "e.g. Free Americano",
    type: "text",
    max: 60,
    // The Loyalty page's own starting settings; everything can be changed there.
    save: (restaurantId, rewardLabel) =>
      saveStampCardAction({
        restaurantId,
        template: "visit",
        stampsRequired: VISITS,
        rewardLabel,
        itemLabel: "",
        cooldownHours: 4,
        dailyCap: 1,
        stampExpiryDays: null,
        rewardValidDays: 30,
        branchIds: [],
        status: "active",
      }),
  },
}

/**
 * The setup checklist on the dashboard home. `full`: a new café's whole first screen, with a greeting
 * and Mooko; otherwise one card with what is left.
 */
export function SetupHome({
  restaurantId,
  name,
  items,
  full,
  note,
  pageHref,
  counts,
}: {
  restaurantId: string
  name: string
  items: SetupItem[]
  full: boolean
  /** Why guests can't open the page, when they can't. */
  note?: string
  /** The guest page, when it is live. */
  pageHref: string | null
  /** The last 7 days. */
  counts: { scans: number; feedback: number }
}) {
  const [open, setOpen] = useState<SetupItemKey | null>(null)
  const mooko = useRef<MascotHandle>(null)
  const todo = items.filter((i) => !i.done)
  const done = items.filter((i) => i.done)
  const left = todo.length === 1 ? "1 quick thing left" : `${todo.length} quick things left`

  useEffect(() => mooko.current?.feel(GREET), [])

  const list = (
    <ul className="setup-card px-4">
      {todo.map((item, i) => (
        <li key={item.key} className="border-t first:border-t-0">
          <TodoRow item={item} first={i === 0} open={open === item.key} onToggle={() => setOpen(open === item.key ? null : item.key)} />
          {open === item.key && FORMS[item.key] ? (
            <OneField restaurantId={restaurantId} itemKey={item.key} onSaved={() => setOpen(null)} />
          ) : null}
        </li>
      ))}
    </ul>
  )

  if (!full) {
    return (
      <section aria-labelledby="setup-left" className="rise [--i:1]">
        <h2 id="setup-left" className="mb-3 font-heading text-lg font-bold tracking-tight">
          {left}
        </h2>
        {list}
      </section>
    )
  }

  return (
    <section aria-label="Set up your café" className="rise space-y-4">
      <h1 className="setup-h1">Salam, {name}.</h1>
      {note ? <p className="text-muted-foreground">{note}</p> : null}
      {/* Wide screens: the count beside the list, instead of a phone column in an empty page. */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-4">
          <div className="setup-corner relative min-h-38 overflow-hidden rounded-3xl bg-brand-black p-5 text-white">
            <p className="font-heading text-[3.5rem] leading-none font-extrabold tracking-tighter text-brand-lime tabular-nums">
              {done.length}
              <span className="text-white/50">/{items.length}</span>
              <span className="sr-only"> done</span>
            </p>
            <p className="mt-2 max-w-[50%] text-white/80">{left}</p>
            <Mascot ref={mooko} line="none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Count value={counts.scans} label="Scans" empty="Put a card on table 1" />
            <Count value={counts.feedback} label="Feedback" empty="Private notes land here" />
          </div>
          {pageHref ? (
            <a
              href={pageHref}
              target="_blank"
              rel="noopener"
              className="pressable grid h-12 place-items-center rounded-full border bg-white font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            >
              See guest page
            </a>
          ) : null}
        </div>
        <div className="space-y-4">
          {list}
          {done.length ? (
            <div>
              <h2 className="mb-2 font-semibold">Done</h2>
              <ul className="flex flex-wrap gap-2">
                {done.map((item) => (
                  <li key={item.key}>
                    <Link
                      href={item.href ?? "/dashboard/profile"}
                      className="pressable inline-flex h-11 items-center gap-1.5 rounded-full bg-brand-lime px-3.5 text-[0.9375rem] font-semibold text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                    >
                      <CheckIcon className="size-4" strokeWidth={2.6} aria-hidden />
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}

function TodoRow({ item, first, open, onToggle }: { item: SetupItem; first: boolean; open: boolean; onToggle: () => void }) {
  const className =
    "pressable flex w-full items-center gap-3.5 rounded-2xl py-3.5 text-left focus-visible:outline-2 focus-visible:outline-foreground"
  const body = (
    <>
      <IconTile icon={ICONS[item.key]} />
      <span className="min-w-0 flex-1">
        <span className="block font-heading text-lg leading-6 font-extrabold tracking-tight">{item.title}</span>
        <span className="block text-[0.9375rem] text-muted-foreground">{item.hint}</span>
      </span>
      {first ? (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-lime text-brand-black">
          <ArrowRightIcon className="size-4" strokeWidth={2.4} aria-hidden />
        </span>
      ) : (
        <span className="grid w-9 shrink-0 place-items-center text-muted-foreground">
          <ChevronRightIcon className={cn("size-5 transition-transform", open && "rotate-90")} aria-hidden />
        </span>
      )}
    </>
  )
  return item.href ? (
    <Link href={item.href} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" aria-expanded={open} onClick={onToggle} className={className}>
      {body}
    </button>
  )
}

function OneField({ restaurantId, itemKey, onSaved }: { restaurantId: string; itemKey: SetupItemKey; onSaved: () => void }) {
  const form = FORMS[itemKey]!
  const [value, setValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, startSaving] = useTransition()

  function submit(e: FormEvent) {
    e.preventDefault()
    startSaving(async () => {
      const result = await form.save(restaurantId, value)
      if (!result.ok) return setError(result.error)
      toast.success(result.message ?? "Saved.")
      onSaved()
    })
  }

  return (
    <form onSubmit={submit} noValidate className="pb-4">
      <label htmlFor={`setup-${itemKey}`} className="mb-1.5 block font-semibold">
        {form.label}
      </label>
      <div className="flex gap-2">
        <input
          id={`setup-${itemKey}`}
          type={form.type}
          autoFocus
          maxLength={form.max}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError(null)
          }}
          placeholder={form.placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `setup-${itemKey}-error` : undefined}
          className={SETUP_FIELD}
        />
        <button
          type="submit"
          disabled={saving || !value.trim()}
          className="pressable inline-flex h-14 shrink-0 items-center gap-2 rounded-2xl bg-brand-black px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:opacity-50"
        >
          {saving ? <Loader2Icon className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
          Save
        </button>
      </div>
      <FieldError id={`setup-${itemKey}-error`}>{error}</FieldError>
    </form>
  )
}

function Count({ value, label, empty }: { value: number; label: string; empty: string }) {
  return (
    <div className="setup-card p-4">
      <p className="font-heading text-[2.5rem] leading-none font-extrabold tracking-tight tabular-nums">{value.toLocaleString("en-PK")}</p>
      <h2 className="mt-2 font-semibold">{label}</h2>
      <p className="text-sm text-muted-foreground">{value ? "Last 7 days" : empty}</p>
    </div>
  )
}
