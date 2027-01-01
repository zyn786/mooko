"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import Link from "next/link"
import { ArrowRightIcon, CameraIcon, LayoutGridIcon, MessageSquareIcon, PencilIcon, PlusIcon, UtensilsIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { SUPPORT_WHATSAPP } from "@/config/site"
import { applyMenuImportAction } from "@/features/menu-import/actions"
import { hasValidPrice, markExisting, toApplyInput, updateItem, validateDraft } from "@/features/menu-import/draft-ops"
import { readMenu } from "@/features/menu-import/read-menu"
import { IMPORT_LIMITS, TEXT_LIMITS, type DraftItem, type DraftMenu } from "@/features/menu-import/schema"
import { blankDish, blankMenu, sampleMenu, tidyDraft } from "../setup"
import { DockButton, dockButton, FieldError, IconTile, SetupShell, StepHead } from "./setup-parts"
import type { SetupData, StepNav } from "./setup-wizard"

type Mode = "photo" | "type" | "sample"
const FILES = "image/jpeg,image/png,image/webp,application/pdf"
const countDishes = (menu: DraftMenu) => menu.categories.reduce((n, c) => n + c.items.length, 0)
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Photo, typed or sample: all three end in the same list to check, and only saving adds it. */
export function MenuStep({ nav, data }: { nav: StepNav; data: SetupData }) {
  const { place, menu: existing } = data
  const [view, setView] = useState<"pick" | "reading" | "review">("pick")
  const [mode, setMode] = useState<Mode | null>(null)
  const [draft, setDraft] = useState<DraftMenu | null>(null)
  const [notes, setNotes] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, startSaving] = useTransition()
  const photo = useRef<HTMLInputElement>(null)
  const reading = useRef<AbortController | null>(null)
  const mooko = useRef<MascotHandle>(null)
  const onMenu = existing.reduce((n, c) => n + c.items.length, 0)

  useEffect(() => () => reading.current?.abort(), [])
  useEffect(() => {
    if (view === "reading") mooko.current?.think()
  }, [view])

  function show(next: typeof view) {
    setView(next)
    window.scrollTo(0, 0)
    requestAnimationFrame(() => document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true }))
  }

  function start(next: Exclude<Mode, "photo">) {
    // Coming back to what was being typed keeps it.
    if (mode !== next || !draft) setDraft(next === "type" ? blankMenu() : sampleMenu())
    setMode(next)
    setNotes([])
    setError(null)
    show("review")
  }

  async function read(list: FileList | null) {
    const files = Array.from(list ?? []).slice(0, IMPORT_LIMITS.maxFiles)
    if (!files.length) return
    setError(null)
    show("reading")
    const controller = new AbortController()
    reading.current = controller
    try {
      const result = await readMenu(place.id, files, controller.signal)
      if (!result) return
      const fresh = tidyDraft(markExisting(result.menu, existing))
      const found = countDishes(fresh)
      const left = countDishes(result.menu) - found
      if (!found) throw new Error(left ? "Every dish in that photo is already on your menu." : "We found no dishes in that photo. Try a closer, brighter one.")
      setMode("photo")
      setDraft({ ...fresh, categories: fresh.categories.map((c) => ({ ...c, name: c.name.trim() || "Menu" })) })
      setNotes([
        ...(list!.length > files.length ? [`Only the first ${files.length} files were read.`] : []),
        ...(result.failed.length ? [`${plural(result.failed.length, "photo", "photos")} couldn't be read.`] : []),
        ...(left ? [`${plural(left, "repeat", "repeats")} left out.`] : []),
        ...result.warnings,
      ])
      show("review")
    } catch (e) {
      setError((e as Error).message)
      show("pick")
    }
  }

  function save() {
    const menu = tidyDraft(draft!)
    const items = menu.categories.flatMap((c) => c.items)
    const noPrice = items.find((i) => i.name.trim() && !hasValidPrice(i))
    const problem = !items.length
      ? "Add at least one dish with a price."
      : noPrice
        ? `Add a price for ${noPrice.name.trim()}.`
        : (validateDraft(menu)[0] ?? null)
    setError(problem)
    if (problem) {
      if (noPrice) document.querySelector<HTMLInputElement>(`[data-price="${noPrice.id}"]`)?.focus()
      return
    }
    startSaving(async () => {
      const result = await applyMenuImportAction(toApplyInput(place.id, menu))
      if (!result.ok) return setError(result.error)
      // Saved: a second visit to this step starts clean instead of adding the same dishes again.
      setDraft(null)
      setMode(null)
      setView("pick")
      nav.next()
    })
  }

  if (view === "reading") {
    return (
      <SetupShell step="menu" done={nav.done}>
        <section role="status" className="overflow-hidden rounded-3xl bg-brand-black text-white">
          <div className="p-5">
            <h1 tabIndex={-1} className="setup-h1">
              Reading your menu…
            </h1>
            <p className="mt-2 text-white/70">Up to a minute. Keep this open.</p>
            <div aria-hidden className="mt-5 h-2 overflow-hidden rounded-full bg-white/15">
              <div className="setup-reading h-full rounded-full bg-brand-lime" />
            </div>
          </div>
          <div className="setup-stage">
            <Mascot ref={mooko} line="none" />
          </div>
        </section>
        <button
          type="button"
          className="pressable h-12 self-center rounded-full px-5 font-semibold text-muted-foreground"
          onClick={() => {
            reading.current?.abort()
            show("pick")
          }}
        >
          Stop
        </button>
      </SetupShell>
    )
  }

  if (view === "review" && draft) {
    return (
      <SetupShell
        step="menu"
        done={nav.done}
        onBack={() => {
          setError(null)
          show("pick")
        }}
        dock={
          <DockButton onClick={save} busy={saving}>
            {saving ? "Saving…" : "Save menu"}
          </DockButton>
        }
      >
        {mode === "photo" ? (
          <StepHead title="Check the prices.">{plural(countDishes(draft), "dish", "dishes")} found. Fix anything wrong.</StepHead>
        ) : (
          <StepHead title="Your dishes.">Names and prices in {data.currency}.</StepHead>
        )}
        {notes.length ? (
          <ul className="space-y-1 text-sm text-muted-foreground">
            {notes.slice(0, 4).map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        ) : null}
        <DishList menu={draft} currency={data.currency} onChange={(menu) => (setDraft(menu), setError(null))} />
        <FieldError id="setup-menu-error">{error}</FieldError>
      </SetupShell>
    )
  }

  const help = `https://wa.me/${SUPPORT_WHATSAPP.replace("+", "")}?text=${encodeURIComponent(
    `Hi Mooko, please add the menu for ${place.name} (${place.pageUrl}). I'll send photos of it here.`,
  )}`
  return (
    <SetupShell
      step="menu"
      done={nav.done}
      onBack={nav.back}
      onSkip={onMenu ? undefined : nav.next}
      dock={
        onMenu ? (
          <DockButton onClick={nav.next}>Continue</DockButton>
        ) : (
          <a href={help} target="_blank" rel="noopener" onClick={nav.next} className={cn(dockButton("white"), "pr-1")}>
            <span className="flex-1 truncate text-center">Too busy? We&apos;ll add it</span>
            <span aria-hidden className="-mr-1 grid size-13 shrink-0 place-items-center rounded-full bg-success text-white">
              <MessageSquareIcon className="size-5" strokeWidth={2.2} />
            </span>
            <span className="sr-only"> (opens WhatsApp)</span>
          </a>
        )
      }
    >
      {onMenu ? (
        <StepHead title="Your menu is on.">{plural(onMenu, "dish", "dishes")} for guests to see. Add more, or go on.</StepHead>
      ) : (
        <StepHead title="Add your menu.">Tap one. You can edit it after.</StepHead>
      )}
      <FieldError id="setup-menu-error">{error}</FieldError>

      {onMenu ? (
        <Link href="/dashboard/menu" className="setup-card pressable flex items-center gap-3.5 p-4">
          <IconTile icon={UtensilsIcon} />
          <span className="min-w-0 flex-1 font-semibold">Edit photos, sizes and prices</span>
          <ArrowRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
      ) : null}

      {data.canScan ? (
        <div>
          <button
            type="button"
            onClick={() => photo.current?.click()}
            className="pressable relative flex h-54 w-full flex-col justify-between overflow-hidden rounded-3xl bg-brand-black p-5 text-left text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            <MenuSheet />
            <IconTile icon={CameraIcon} lime />
            <span className="flex items-end justify-between gap-3">
              <span>
                <span className="setup-h2 block text-[1.625rem]">Snap your menu</span>
                <span className="mt-1 block text-white/70">Fastest. We type it for you.</span>
              </span>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-lime text-brand-black">
                <ArrowRightIcon className="size-4" strokeWidth={2.4} aria-hidden />
              </span>
            </span>
          </button>
          <input
            ref={photo}
            type="file"
            accept={FILES}
            multiple
            tabIndex={-1}
            aria-hidden
            className="hidden"
            onChange={(e) => {
              void read(e.target.files)
              e.target.value = ""
            }}
          />
          <p className="mt-2 px-1 text-xs text-muted-foreground">
            Up to {IMPORT_LIMITS.maxFiles} photos or a PDF. An AI reads them: they go to DeepSeek in China, and Mooko doesn&apos;t keep them.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <ModeCard icon={PencilIcon} title="Type it" hint="Start with 3 dishes" className="setup-card" hintClass="text-muted-foreground" onClick={() => start("type")} />
        <ModeCard icon={LayoutGridIcon} title="Use a sample" hint="Edit a ready menu" className="rounded-3xl bg-brand-lime" onClick={() => start("sample")} />
      </div>
    </SetupShell>
  )
}

function ModeCard({
  icon,
  title,
  hint,
  hintClass,
  className,
  onClick,
}: {
  icon: typeof PencilIcon
  title: string
  hint: string
  hintClass?: string
  className: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "pressable flex min-h-41 flex-col justify-between gap-3 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        className,
      )}
    >
      <IconTile icon={icon} />
      <span>
        <span className="setup-h2 block">{title}</span>
        <span className={cn("mt-1 block text-[0.9375rem]", hintClass)}>{hint}</span>
      </span>
    </button>
  )
}

/** Names and prices as rows. Photos, sizes and descriptions come later, in the menu editor. */
function DishList({ menu, currency, onChange }: { menu: DraftMenu; currency: string; onChange: (menu: DraftMenu) => void }) {
  const list = useRef<HTMLElement>(null)
  const titled = menu.categories.length > 1
  const remove = (id: string) =>
    onChange({ ...menu, categories: menu.categories.map((c) => ({ ...c, items: c.items.filter((i) => i.id !== id) })) })

  function add() {
    const dish = blankDish()
    const last = menu.categories.length - 1
    onChange({ ...menu, categories: menu.categories.map((c, i) => (i === last ? { ...c, items: [...c.items, dish] } : c)) })
    requestAnimationFrame(() => list.current?.querySelector<HTMLInputElement>(`[data-name="${dish.id}"]`)?.focus())
  }

  return (
    <section ref={list} aria-label="Dishes" className="setup-dark flex flex-col gap-2 rounded-3xl bg-brand-black p-3 text-white">
      {menu.categories.map((cat) => (
        <div key={cat.id} role="group" aria-label={cat.name} className="contents">
          {titled && cat.items.length ? <h2 className="px-2 pt-2 text-sm font-semibold text-white/70">{cat.name}</h2> : null}
          {cat.items.map((item, i) => (
            <DishRow
              key={item.id}
              item={item}
              fallback={`Dish ${i + 1}`}
              currency={currency}
              onEdit={(patch) => onChange(updateItem(menu, item.id, patch))}
              onRemove={() => remove(item.id)}
            />
          ))}
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="pressable flex h-12 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/25 font-semibold focus-visible:outline-2 hover:border-brand-lime"
      >
        <PlusIcon className="size-4" strokeWidth={2.4} aria-hidden /> Add a dish
      </button>
    </section>
  )
}

const PRICE =
  "h-11 w-20 shrink-0 rounded-full bg-white/10 px-2 text-center text-base font-semibold tabular-nums placeholder:text-brand-lime focus-visible:outline-2"
const digits = (text: string) => text.replace(/[^\d.]/g, "")

function DishRow({
  item,
  fallback,
  currency,
  onEdit,
  onRemove,
}: {
  item: DraftItem
  fallback: string
  currency: string
  onEdit: (patch: Partial<DraftItem>) => void
  onRemove: () => void
}) {
  const name = item.name.trim() || fallback
  // Worth a look: no price yet, or the reader wasn't sure.
  const check = item.name.trim() && (!hasValidPrice(item) || item.flags.some((f) => f === "unclear" || f === "price_outlier"))
  const ring = check && "ring-2 ring-brand-lime"
  return (
    <div className="rounded-2xl bg-white/[.08] p-1.5">
      <div className="flex items-center gap-1">
        <input
          data-name={item.id}
          aria-label={`${fallback} name`}
          maxLength={TEXT_LIMITS.itemName}
          value={item.name}
          onChange={(e) => onEdit({ name: e.target.value })}
          placeholder={fallback}
          className="h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2.5 text-base font-semibold placeholder:text-white/60 focus-visible:outline-2"
        />
        {item.variants.length ? null : (
          <input
            data-price={item.id}
            aria-label={`Price of ${name} in ${currency}`}
            inputMode="decimal"
            maxLength={10}
            value={item.price}
            onChange={(e) => onEdit({ price: digits(e.target.value) })}
            placeholder="Price"
            className={cn(PRICE, ring)}
          />
        )}
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={onRemove}
          className="pressable grid h-11 w-9 shrink-0 place-items-center rounded-xl text-white/70 focus-visible:outline-2 hover:text-white"
        >
          <XIcon className="size-4" strokeWidth={2.4} aria-hidden />
        </button>
      </div>
      {item.variants.map((v, i) => (
        <div key={i} className="mt-1 flex items-center gap-1 pr-10">
          <span className="min-w-0 flex-1 truncate px-2.5 text-sm text-white/80">{v.label}</span>
          <input
            data-price={i === 0 ? item.id : undefined}
            aria-label={`Price of ${name}, ${v.label}, in ${currency}`}
            inputMode="decimal"
            maxLength={10}
            value={v.price}
            onChange={(e) => onEdit({ variants: item.variants.map((x, j) => (j === i ? { ...x, price: digits(e.target.value) } : x)) })}
            placeholder="Price"
            className={cn(PRICE, ring)}
          />
        </div>
      ))}
      {check && item.note ? <p className="px-2.5 pt-1 pb-1.5 text-sm text-brand-lime">{item.note}</p> : null}
    </div>
  )
}

/** A menu in a camera's frame. */
function MenuSheet() {
  return (
    <svg className="absolute top-4 right-4 h-28 max-[22.5rem]:h-24" viewBox="0 0 132 132" fill="none" strokeLinecap="round" aria-hidden>
      <g transform="rotate(7 66 66)">
        <rect x="32" y="22" width="68" height="88" rx="8" fill="#fff" />
        <path d="M52 38h28" stroke="#111" strokeWidth="6" />
        <path d="M43 56h26M43 70h20M43 84h28M43 98h16" stroke="#B9B9B3" strokeWidth="5" />
        <path d="M84 56h7M84 70h7M84 84h7M84 98h7" stroke="#94CC2E" strokeWidth="5" />
      </g>
      <path
        d="M6 30V16A10 10 0 0 1 16 6h14M102 6h14a10 10 0 0 1 10 10v14M126 102v14a10 10 0 0 1-10 10h-14M30 126H16a10 10 0 0 1-10-10v-14"
        stroke="#C7F36B"
        strokeWidth="5"
      />
    </svg>
  )
}
