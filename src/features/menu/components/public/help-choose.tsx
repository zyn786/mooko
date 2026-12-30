"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeftIcon, ChevronRightIcon, SparklesIcon, UtensilsIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { useSheetSwipe } from "@/lib/sheet-mobile"
import { dietaryOptions } from "../../diet"
import { budgetCaps, fitting, recommend, type Answers } from "../../guest-picks"
import type { MenuCategory, MenuItem } from "../../queries"
import { TAG_LABEL } from "../../tags"
import { Price } from "./item-parts"

type Option = { label: string; answer: Answers }
type Step = { title: string; options: Option[] }

/**
 * "Help me choose": up to three questions (category, preference, budget), then up to three dishes in
 * stock. Questions come from the menu itself; one that wouldn't narrow anything is left out.
 */
export function HelpChoose({
  categories,
  onSelect,
  className,
}: {
  categories: MenuCategory[]
  onSelect: (item: MenuItem) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<Answers[]>([])
  const [el, setEl] = useState<HTMLElement | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  useSheetSwipe(el, { onOpenChange: setOpen, overlaySelector: '[data-slot="sheet-overlay"]' })

  const items = useMemo(() => categories.flatMap((c) => c.items).filter((i) => i.isAvailable), [categories])
  const answers = useMemo<Answers>(() => Object.assign({}, ...picked), [picked])

  const steps = useMemo(() => {
    const list: Step[] = []
    const inStock = categories.filter((c) => c.items.some((i) => i.isAvailable))
    if (inStock.length > 1) {
      list.push({
        title: "What are you in the mood for?",
        options: [
          ...inStock.map((c) => ({ label: c.name, answer: { categoryId: c.id } })),
          { label: "Surprise me", answer: { categoryId: null } },
        ],
      })
    }
    const tags = dietaryOptions(items)
    if (tags.length) {
      list.push({
        title: "Any preference?",
        options: [
          ...tags.map((t) => ({ label: TAG_LABEL[t], answer: { tag: t } })),
          { label: "No preference", answer: { tag: null } },
        ],
      })
    }
    // Budgets that make sense for the chosen category (a coffee and a pizza differ).
    const pool = fitting(items, { categoryId: answers.categoryId })
    const caps = budgetCaps(pool.map((i) => i.priceMinor))
    if (caps.length) {
      list.push({
        title: "What’s your budget?",
        options: [
          ...caps.map((cap) => ({ label: `Under ${formatMoney(cap, items[0]!.currency)}`, answer: { cap } })),
          { label: "Any budget", answer: { cap: null } },
        ],
      })
    }
    return list
  }, [categories, items, answers.categoryId])

  const index = picked.length
  const step = steps[index]
  const results = step ? [] : recommend(items, answers)

  // Each step replaces the last one: move focus to its title so screen readers announce it.
  useEffect(() => {
    if (open && index > 0) titleRef.current?.focus()
  }, [open, index])

  // A short menu is quicker to read than to answer questions about.
  if (items.length < 6 || !steps.length) return null

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => {
          setPicked([])
          setOpen(true)
        }}
        aria-haspopup="dialog"
        className={cn(
          "pressable inline-flex h-12 items-center gap-2 rounded-full bg-brand-black px-5 text-sm font-semibold text-white shadow-lg",
          className,
        )}
      >
        <SparklesIcon className="size-5 text-brand-lime" aria-hidden />
        Help me choose
      </button>
      <SheetContent
        ref={setEl}
        side="bottom"
        showCloseButton={false}
        swipeToDismiss={false}
        aria-describedby={undefined}
        className="mx-auto flex max-h-[88dvh] max-w-md flex-col gap-0 overflow-hidden rounded-t-3xl"
      >
        <div className="shrink-0 space-y-4 px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            {index > 0 ? (
              <button
                type="button"
                aria-label="Previous question"
                onClick={() => setPicked((p) => p.slice(0, -1))}
                className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-muted"
              >
                <ArrowLeftIcon className="size-5" aria-hidden />
              </button>
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">
                {step ? `Step ${index + 1} of ${steps.length}` : "In stock now"}
              </p>
              <SheetTitle ref={titleRef} tabIndex={-1} className="font-heading text-lg leading-snug font-semibold text-foreground outline-none">
                {step ? step.title : "Picked from the menu"}
              </SheetTitle>
            </div>
            <SheetClose aria-label="Close" className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-muted">
              <XIcon className="size-5" aria-hidden />
            </SheetClose>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div
              className="h-full rounded-full bg-brand-lime"
              style={{ width: `${step ? Math.round(((index + 1) * 100) / (steps.length + 1)) : 100}%` }}
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {step ? (
            <ul className="flex flex-col gap-2.5">
              {step.options.map((o) => {
                const n = fitting(items, { ...answers, ...o.answer }).length
                return (
                  <li key={o.label}>
                    <button
                      type="button"
                      disabled={n === 0}
                      onClick={() => setPicked((p) => [...p, o.answer])}
                      className="pressable flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-2.5 text-left hover:border-brand-black disabled:border-border disabled:bg-muted disabled:text-muted-foreground"
                    >
                      <span className="min-w-0 font-heading font-semibold break-words">{o.label}</span>
                      <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground tabular-nums">
                        {n ? `${n} ${n === 1 ? "item" : "items"}` : "None"}
                        <ChevronRightIcon className="size-5" aria-hidden />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <>
              <ul className="flex flex-col gap-2.5">
                {results.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => {
                        setOpen(false)
                        onSelect(item)
                      }}
                      className="pressable flex w-full items-center gap-3 rounded-2xl border bg-white p-2.5 text-left hover:border-brand-black"
                    >
                      <Thumb item={item} />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 font-heading font-semibold break-words">{item.name}</span>
                        <Price item={item} />
                      </span>
                      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setPicked([])}
                className="pressable mt-4 h-12 w-full rounded-full bg-muted text-sm font-semibold"
              >
                Start over
              </button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** 64px photo, or a plate icon. */
function Thumb({ item }: { item: MenuItem }) {
  return (
    <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
        <img
          src={cldUrl(item.imageUrl, { width: 128, height: 128 })}
          alt=""
          width={64}
          height={64}
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        <UtensilsIcon className="size-5 text-muted-foreground/60" aria-hidden />
      )}
    </span>
  )
}
