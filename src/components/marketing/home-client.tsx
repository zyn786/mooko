"use client"

import Image from "next/image"
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { CheckIcon, CopyIcon, UtensilsIcon } from "lucide-react"
import { cn } from "cn"
import { SAMPLE, SAMPLE_DISHES, type SampleDish } from "./sample"

/* Small client islands for the home page; everything else there is server-rendered. */

/* ---------------- Digital menu card: working category tabs ---------------- */

const TABS = ["All", ...SAMPLE.categories] as const

/** WAI-ARIA tabs (arrow keys, Home/End) that filter the six sample dishes. */
export function MenuTabs() {
  const [active, setActive] = useState(0)
  const base = useId()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const last = TABS.length - 1
    const next =
      e.key === "ArrowRight"
        ? active === last
          ? 0
          : active + 1
        : e.key === "ArrowLeft"
          ? active === 0
            ? last
            : active - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null
    if (next === null) return
    e.preventDefault()
    setActive(next)
    tabs.current[next]?.focus()
  }

  const tab = TABS[active]!
  const dishes = tab === "All" ? SAMPLE_DISHES : SAMPLE_DISHES.filter((d) => d.category === tab)
  return (
    <div className="mt-6">
      <div
        role="tablist"
        aria-label="Sample menu categories"
        onKeyDown={onKeyDown}
        className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1"
      >
        {TABS.map((t, i) => (
          <button
            key={t}
            ref={(el) => {
              tabs.current[i] = el
            }}
            id={`${base}-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={active === i}
            aria-controls={`${base}-panel`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            className={cn(
              "inline-flex h-11 shrink-0 items-center rounded-full px-4 text-[15px] font-semibold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime",
              active === i ? "bg-brand-lime text-brand-black" : "bg-white/[0.06] text-white/80 ring-1 ring-white/10 hover:text-white",
            )}
          >
            {t}
          </button>
        ))}
      </div>
      {/* Phones: compact rows and at most 4 dishes, so the card stays short. */}
      {/* tabpanel on a wrapper: a <ul> must keep its list role (axe aria-allowed-role). */}
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${active}`} className="mt-4 max-sm:mt-3">
        <ul className="space-y-2 max-sm:space-y-1.5 max-sm:[&>li:nth-child(n+5)]:hidden">
          {dishes.map((d) => (
            <DarkDishRow key={d.name} dish={d} />
          ))}
        </ul>
      </div>
    </div>
  )
}

function DarkDishRow({ dish }: { dish: SampleDish }) {
  const photo = dish.photo ?? null
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-2xl bg-[#1F1F1F] p-2.5 ring-1 ring-white/[0.06] max-sm:gap-2.5 max-sm:rounded-xl max-sm:p-2",
        dish.soldOut && "opacity-55",
      )}
    >
      <span
        aria-hidden
        className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#E4E7DC] text-black/35 max-sm:size-10 max-sm:rounded-lg max-sm:[&_svg]:size-4"
      >
        {photo ? <Image src={photo} alt="" fill sizes="56px" className="object-cover" /> : <UtensilsIcon className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{dish.name}</span>
        <span className={cn("block truncate text-[13px] text-white/55", !dish.soldOut && "max-sm:hidden")}>
          {dish.soldOut ? "Sold out" : dish.note}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="flex items-center gap-1.5">
          {dish.off ? (
            <span className="rounded-full bg-brand-lime px-2 text-[12px] leading-6 font-semibold text-brand-black tabular-nums">
              −{dish.off}%
            </span>
          ) : null}
          <span
            className={cn(
              "rounded-full bg-white/[0.08] px-3 font-heading text-[14px] leading-8 font-bold tabular-nums",
              dish.soldOut && "line-through",
            )}
          >
            <span className="sr-only">PKR </span>
            {dish.price}
          </span>
        </span>
        {dish.was ? (
          <s className="text-[12px] text-white/50 tabular-nums">
            <span className="sr-only">was </span>
            {dish.was}
          </s>
        ) : null}
      </span>
    </li>
  )
}

/* ---------------- Wi-Fi card: copy button ---------------- */

/** Copies the sample password; shows "Password copied" only when the clipboard write succeeds. */
export function CopyWifiButton() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(t)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(SAMPLE.wifiPassword)
      setCopied(true)
    } catch {
      // Clipboard blocked: leave the button as it is rather than claim success.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-black",
        copied ? "bg-white text-brand-black" : "bg-brand-black text-white",
      )}
    >
      {copied ? <CheckIcon className="size-4" aria-hidden /> : <CopyIcon className="size-4" aria-hidden />}
      <span aria-live="polite">{copied ? "Password copied" : "Copy password"}</span>
    </button>
  )
}

/* ---------------- How it works: active step follows the panel in view ---------------- */

export function HowSteps({ steps }: { steps: { title: string; body: string }[] }) {
  const [active, setActive] = useState(0)
  useEffect(() => {
    const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-how-panel]"))
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.howPanel))
        }
      },
      // A panel is "current" while it covers the middle of the viewport.
      { rootMargin: "-50% 0px -50% 0px", threshold: 0 },
    )
    panels.forEach((p) => io.observe(p))
    return () => io.disconnect()
  }, [])

  return (
    <ol className="ed-how-list mt-10">
      {steps.map((s, i) => (
        <li
          key={s.title}
          className="ed-how-step"
          data-active={active === i ? "" : undefined}
          aria-current={active === i ? "step" : undefined}
        >
          <span className="ed-disc tabular-nums" aria-hidden>
            {i + 1}
          </span>
          <span className="min-w-0 pt-2">
            <span className="ed-how-step-title block">
              <span className="sr-only">Step {i + 1}: </span>
              {s.title}
            </span>
            <span className="mt-2 block text-base text-[#6B6B6B]">{s.body}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
