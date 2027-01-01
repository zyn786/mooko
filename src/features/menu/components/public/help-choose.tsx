"use client"

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react"
import {
  ArrowLeftIcon,
  ArrowUpIcon,
  CakeSliceIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CoffeeIcon,
  CupSodaIcon,
  DicesIcon,
  Loader2Icon,
  SparklesIcon,
  UtensilsIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { GREET, PERCHED } from "@/components/mascot/engine"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { MascotSays } from "@/components/mascot/says"
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { useSheetSwipe } from "@/lib/sheet-mobile"
import { askAiPicks } from "../../ai-actions"
import { WISH_MAX, type AiPick } from "../../ai-picks"
import { TASTE_LABEL, type Kind } from "../../dish-facts"
import { FEATURED_BADGE_LABELS } from "../../featured"
import {
  capsToAsk,
  comboPairs,
  countFor,
  nextQuestion,
  rankPicks,
  round,
  surprise as surprisePicks,
  tastesToAsk,
  variedPairs,
  type Answers,
  type Dish as Facts,
  type Pair,
  type Question,
} from "../../guest-picks"
import type { MenuOrdering } from "../../ordering"
import type { MenuCategory, MenuItem } from "../../queries"
import { TAG_LABEL } from "../../tags"
import { percentOff } from "./item-parts"
import { AddButton, Thumb, type QuickAdd } from "./mini-card"

type Dish = MenuItem & Facts

/** `photo`: of a dish that stands for this answer. */
type Option = { key: string; label: string; answer: Answers; count: number; icon?: LucideIcon; photo?: string | null }

type Props = {
  categories: MenuCategory[]
  /** What can be suggested. */
  dishes: Dish[]
  /** Dish ids saved on this device; they are suggested first. */
  favourites: ReadonlySet<string>
  /** Guests can type a wish, answered by AI for this café; null without it. */
  aiSlug: string | null
  ordering?: MenuOrdering
  onAdd: QuickAdd
  onSelect: (item: MenuItem) => void
}

/** Kept while the guest is on the menu, so a look at a dish doesn't lose the suggestions. */
type Talk = {
  answers: Answers
  /** Questions answered, in order. */
  asked: Question[]
  /** The answer being changed from the results. */
  editing: Question | null
  /** Which group of suggestions is shown. */
  turn: number
  /** What the guest typed and what the AI picked for it. */
  wish: { text: string; picks: AiPick[] } | null
}
const FRESH: Talk = { answers: {}, asked: [], editing: null, turn: 0, wish: null }

/** A short menu is quicker to read than to answer questions about. */
export function canHelpChoose(items: readonly MenuItem[]) {
  return items.filter((i) => i.isAvailable).length >= 6
}

/**
 * The button at the bottom of the menu with Mooko sitting behind it, and the questions it opens.
 * Mooko ducks while the page scrolls and dozes off after 20 quiet seconds. `compact`: one word,
 * to make room for the order button.
 */
export function HelpChoose({ compact, tip, onOpen, ...props }: Props & { compact: boolean; tip: ReactNode; onOpen: () => void }) {
  const [open, setOpen] = useState(false)
  const [talk, setTalk] = useState(FRESH)
  const [el, setEl] = useState<HTMLElement | null>(null)
  const mascot = useRef<MascotHandle>(null)
  useSheetSwipe(el, { onOpenChange: setOpen, overlaySelector: '[data-slot="sheet-overlay"]' })
  useEffect(() => mascot.current?.feel(PERCHED), [])

  function start() {
    onOpen()
    setOpen(true)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div data-mascot-host className="relative isolate shrink-0">
        <div role="status">{tip}</div>
        {/* A second way in for the pointer; the button below is the real control. */}
        <div className={cn("mascot-spot", compact && "mascot-spot-short")} onClick={start}>
          <Mascot ref={mascot} line="none" ducks rises sleepAfter={20_000} />
        </div>
        <button
          type="button"
          data-help
          onClick={start}
          aria-haspopup="dialog"
          aria-label="Help me choose"
          className={cn(
            "pressable pointer-events-auto inline-flex h-12 items-center justify-center rounded-full bg-brand-black text-[15px] font-semibold text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            compact ? "w-21 gap-1.5 max-[359px]:w-18 max-[359px]:gap-1" : "gap-2 px-5",
          )}
        >
          <SparklesIcon className={cn("shrink-0 text-brand-lime", compact ? "size-4" : "size-5")} aria-hidden />
          {compact ? "Help" : "Help me choose"}
        </button>
      </div>
      <SheetContent
        ref={setEl}
        side="bottom"
        showCloseButton={false}
        swipeToDismiss={false}
        aria-describedby={undefined}
        // The question gets the focus (Wizard), not the first button.
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="mx-auto flex max-h-[90dvh] max-w-md flex-col gap-0 overflow-hidden rounded-t-3xl bg-white md:inset-y-0 md:my-auto md:h-fit md:rounded-3xl"
      >
        <Wizard {...props} talk={talk} setTalk={setTalk} onClose={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}

const TITLE: Record<Question, string> = {
  mood: "What are you in the mood for?",
  taste: "Any preference?",
  cap: "What’s your budget?",
}
const PROGRESS: Record<Question, number> = { mood: 25, taste: 50, cap: 75 }

function without(a: Answers, q: Question): Answers {
  return {
    ...a,
    ...(q === "mood" ? { categoryId: undefined, kind: undefined, combo: undefined } : q === "taste" ? { taste: undefined } : { cap: undefined }),
  }
}

const KINDS: { kind: Kind; label: string; icon: LucideIcon }[] = [
  { kind: "food", label: "Food", icon: UtensilsIcon },
  { kind: "drink", label: "Drinks", icon: CupSodaIcon },
  { kind: "sweet", label: "Sweets", icon: CakeSliceIcon },
]

/** Answers built from the menu itself; one that finds nothing is left out. */
function optionsFor(q: Question, categories: MenuCategory[], items: Dish[], answers: Answers): Option[] {
  const others = without(answers, q)
  const option = (key: string, label: string, answer: Answers): Option => ({
    key,
    label,
    answer,
    count: countFor(items, { ...others, ...answer }),
  })
  if (q === "taste") {
    return [
      ...tastesToAsk(items, others).map((taste) => option(taste, TASTE_LABEL[taste], { taste })),
      option("any", "No preference", { taste: null }),
    ]
  }
  if (q === "cap") {
    const currency = items[0]?.currency ?? "PKR"
    return [
      ...capsToAsk(items, others).map((cap) => option(String(cap), `Under ${formatMoney(cap, currency)}`, { cap })),
      option("any", "Any budget", { cap: null }),
    ]
  }
  // "Food" only helps where it stands for several categories, next to drinks or sweets.
  const kinds = KINDS.filter(({ kind }) => new Set(items.filter((i) => i.kind === kind).map((i) => i.categoryId)).size > 1)
  const mixed = new Set(items.map((i) => i.kind)).size > 1
  const mood = (answer: Answers): Answers => ({ categoryId: undefined, kind: undefined, combo: undefined, ...answer })
  return [
    ...(mixed ? kinds.map(({ kind, label, icon }) => ({ ...option(kind, label, mood({ kind })), icon })) : []),
    { ...option("combo", "Drink + bite", mood({ combo: true })), icon: CoffeeIcon },
    ...categories.map((c) => {
      const answer = mood({ categoryId: c.id })
      const best = rankPicks(items, { ...others, ...answer }).find((i) => i.imageUrl)
      return { ...option(c.id, c.name, answer), photo: best?.imageUrl ?? null }
    }),
  ].filter((o) => o.count > 0)
}

/** The given answer in words, for its chip on the results. */
function answerLabel(q: Question, a: Answers, categories: MenuCategory[], currency: string): string {
  if (q === "taste") return a.taste ? TASTE_LABEL[a.taste] : "No preference"
  if (q === "cap") return a.cap ? `Under ${formatMoney(a.cap, currency)}` : "Any budget"
  if (a.combo) return "Drink + bite"
  return KINDS.find((k) => k.kind === a.kind)?.label ?? categories.find((c) => c.id === a.categoryId)?.name ?? ""
}

/** Why this dish: only what the guest saved, the café marked or the menu says. */
function whyPicked(item: MenuItem, favourites: ReadonlySet<string>, taste: Answers["taste"]): string {
  const off = percentOff(item)
  const words = [
    taste ? TASTE_LABEL[taste] : null,
    favourites.has(item.id) ? "In your favourites" : null,
    item.featuredBadge ? FEATURED_BADGE_LABELS[item.featuredBadge] : item.isFeatured ? "Featured by the café" : null,
    off ? `${off}% off` : null,
    ...item.tags.map((tag) => TAG_LABEL[tag]),
  ]
  return [...new Set(words.filter(Boolean))].slice(0, 3).join(" · ")
}

function unit({ count, answer }: Option) {
  return `${count} ${answer.combo ? (count === 1 ? "pair" : "pairs") : count === 1 ? "dish" : "dishes"}`
}

/** One of the groups of three. */
const anyTurn = (dishes: number) => Math.floor(Math.random() * Math.ceil(dishes / 3))

const FOOT = "pressable h-12 flex-1 rounded-full text-[15px] font-semibold"

function Wizard({
  categories,
  dishes,
  favourites,
  aiSlug,
  ordering,
  onAdd,
  onSelect,
  onClose,
  talk,
  setTalk,
}: Props & { onClose: () => void; talk: Talk; setTalk: (talk: Talk) => void }) {
  const [back, setBack] = useState(false)
  /** The option just tapped, lit up for a moment. */
  const [lit, setLit] = useState<string | null>(null)
  const mascot = useRef<MascotHandle>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const timer = useRef(0)
  const [text, setText] = useState(talk.wish?.text ?? "")
  const [asking, setAsking] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  /** Goes up with every step, so an answer that comes too late is dropped. */
  const step = useRef(0)

  const { answers, asked, editing, turn, wish } = talk
  const items = dishes.filter((i) => i.isAvailable)
  const currency = items[0]?.currency ?? "PKR"
  const question = wish ? null : (editing ?? nextQuestion(items, answers))
  const options = question ? optionsFor(question, categories, items, answers) : []
  const fits = countFor(items, answers)

  const pairs = !question && answers.combo ? variedPairs(comboPairs(items, answers)) : []
  const pair = pairs[turn % Math.max(1, pairs.length)]
  const reasons = new Map(wish?.picks.map((p) => [p.id, p.why]))
  const ranked = wish
    ? wish.picks.flatMap((p) => items.find((i) => i.id === p.id) ?? [])
    : question || answers.combo
      ? []
      : rankPicks(items, answers, favourites)
  const picks = answers.combo === false && !answers.kind && !answers.categoryId ? surprisePicks(ranked, turn) : round(ranked, turn, 3)
  const surprised = !question && !asked.length && !wish

  // Each step replaces the last one: move focus to its title so screen readers read it.
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    mascot.current?.feel(question ? GREET : 5)
    if (!question) mascot.current?.cheer("love", "heart")
  }, [question, turn])
  useEffect(() => () => clearTimeout(timer.current), [])

  function go(next: Talk, backwards = false) {
    step.current++
    setAsking(false)
    setProblem(null)
    setLit(null)
    setBack(backwards)
    setTalk(next)
  }
  function pick(key: string, next: Talk) {
    if (lit) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go(next)
    navigator.vibrate?.(6)
    setLit(key)
    mascot.current?.cheer(4, "check")
    timer.current = window.setTimeout(() => go(next), 200)
  }
  async function ask(e: FormEvent) {
    e.preventDefault()
    const words = text.trim()
    if (!aiSlug || asking) return
    if (words.length < 2) return setProblem("Tell me in a few words what you feel like.")
    const mine = ++step.current
    setAsking(true)
    setProblem(null)
    mascot.current?.think()
    const result = await askAiPicks({ slug: aiSlug, wish: words }).catch(() => null)
    if (mine !== step.current) return
    if (result?.ok && result.picks.length) return go({ ...FRESH, wish: { text: words, picks: result.picks } })
    setAsking(false)
    mascot.current?.cheer("unsure", "search")
    setProblem(
      !result
        ? "No connection. Try again, or pick one below."
        : result.ok
          ? "I found nothing like that on this menu. Try other words, or pick one below."
          : result.error,
    )
  }
  const answered = (q: Question, a: Answers): Talk => ({
    wish: null,
    answers: { ...answers, ...a },
    asked: editing ? asked : [...asked, q],
    editing: null,
    turn: 0,
  })
  /** Straight to the picks, starting somewhere else each time. */
  function surprise() {
    pick("surprise", { ...FRESH, answers: { combo: false, taste: null, cap: null }, turn: anyTurn(items.length) })
  }
  function goBack() {
    const last = asked.at(-1)
    if (editing) go({ ...talk, editing: null }, true)
    else if (last) go({ ...FRESH, answers: without(answers, last), asked: asked.slice(0, -1) }, true)
    else go(FRESH, true)
  }
  const open = (item: MenuItem) => {
    onClose()
    onSelect(item)
  }

  return (
    <div data-slot="sheet-scroll" className={cn("@container min-h-0 overflow-y-auto overscroll-contain p-5", question ? "pb-[max(1.5rem,env(safe-area-inset-bottom))]" : "pb-0")}>
      <div className="flex min-h-11 items-center gap-3">
        {question && !asked.length && !editing ? null : (
          <button type="button" aria-label="Back" onClick={goBack} className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-muted">
            <ArrowLeftIcon className="size-5" aria-hidden />
          </button>
        )}
        <p className="line-clamp-2 min-w-0 flex-1 break-words text-[13px] font-medium text-muted-foreground tabular-nums">
          {question
            ? asked.length && !editing
              ? `${fits} ${answers.combo ? "pairs" : "dishes"} fit so far`
              : "Help me choose"
            : pair
              ? "A drink with something to eat"
              : wish
                ? `For “${wish.text}”`
                : surprised
                ? "A bit of everything"
                : ranked.length > 3
                  ? `3 of ${ranked.length} dishes that fit`
                  : "What fits best"}
        </p>
        <SheetClose aria-label="Close" className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-muted">
          <XIcon className="size-5" aria-hidden />
        </SheetClose>
      </div>

      <div className="-mt-1 @md:-mt-4">
        <MascotSays ref={mascot} soft>
          {/* SheetTitle has its own size: take the bubble's. */}
          <SheetTitle ref={title} tabIndex={-1} className="text-[length:inherit] leading-[inherit] font-bold outline-none">
            {question
              ? TITLE[question]
              : pair
                ? "How about this pair?"
                : surprised || turn > 0
                  ? "How about these?"
                  : picks.length === 1
                    ? "This one’s for you"
                    : "I think you’ll like these"}
          </SheetTitle>
        </MascotSays>
      </div>
      <div aria-hidden className="mascot-bar" style={{ "--bar-fill": `${question ? PROGRESS[question] : 100}%` } as CSSProperties} />

      {/* Keyed: every step slides in, from the left on the way back. */}
      <div key={`${question}:${turn}`} className="mt-4" style={{ "--from": back ? "-28px" : "28px" } as CSSProperties}>
        {question === "mood" ? (
          <>
            {aiSlug && !editing ? (
              <form onSubmit={ask} className="slide-in mb-4">
                <label htmlFor="help-wish" className="mb-1.5 block text-[13px] font-medium">
                  Say it in your own words
                </label>
                <div className="flex items-center gap-2 rounded-full border border-input bg-white p-1 pl-4 focus-within:border-brand-black">
                  <input
                    id="help-wish"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    readOnly={asking}
                    maxLength={WISH_MAX}
                    enterKeyHint="send"
                    autoComplete="off"
                    placeholder="Something cold and fruity"
                    className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                  />
                  <button
                    type="submit"
                    aria-label={asking ? "Looking for dishes" : "Ask"}
                    aria-disabled={asking}
                    className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-brand-lime text-brand-black"
                  >
                    {asking ? <Loader2Icon className="size-5 animate-spin" aria-hidden /> : <ArrowUpIcon className="size-5" aria-hidden />}
                  </button>
                </div>
                <p role="status" className={cn("text-[13px] font-medium", (asking || problem) && "mt-1.5")}>
                  {asking ? "Looking through the menu…" : problem}
                </p>
              </form>
            ) : null}
            {editing ? null : (
              <button
                type="button"
                onClick={surprise}
                className={cn(
                  "slide-in pressable mb-2.5 flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left",
                  lit === "surprise" ? "bg-brand-lime text-brand-black" : "bg-brand-black text-white",
                )}
              >
                <DicesIcon className={cn("size-5 shrink-0", lit !== "surprise" && "text-brand-lime")} aria-hidden />
                <span className="flex-1 font-heading font-semibold">Surprise me</span>
                <ChevronRightIcon className="size-5 shrink-0" aria-hidden />
              </button>
            )}
            <ul className="grid grid-cols-2 gap-2.5">
              {options.map((o, i) => (
                <li
                  key={o.key}
                  className="slide-in"
                  style={{ "--i": Math.min(i + 1, 6) } as CSSProperties}
                >
                  <MoodTile option={o} photo={!o.icon && options.some((x) => x.photo)} lit={lit === o.key} onPick={() => pick(o.key, answered("mood", o.answer))} />
                </li>
              ))}
            </ul>
          </>
        ) : question ? (
          <ul className="flex flex-col gap-2.5">
            {options.map((o, i) => (
              <li key={o.key} className="slide-in" style={{ "--i": i } as CSSProperties}>
                <button
                  type="button"
                  onClick={() => pick(o.key, answered(question, o.answer))}
                  className={cn(
                    "pressable flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left",
                    lit === o.key ? "border-brand-lime bg-brand-lime" : "hover:border-brand-black",
                  )}
                >
                  <span className="min-w-0 flex-1 font-heading leading-[1.375rem] font-semibold break-words">{o.label}</span>
                  <span className={cn("shrink-0 text-[13px] tabular-nums", lit !== o.key && "text-muted-foreground")}>{unit(o)}</span>
                  <ChevronRightIcon className={cn("size-5 shrink-0", lit !== o.key && "text-muted-foreground")} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <>
            {asked.length ? (
              <ul aria-label="Your answers" className="-mx-5 mb-2 flex no-scrollbar gap-x-2 overflow-x-auto overscroll-x-contain px-5">
                {asked.map((q) => {
                  const label = answerLabel(q, answers, categories, currency)
                  return (
                    <li key={q} className="shrink-0">
                      <button
                        type="button"
                        aria-label={`Change: ${label}`}
                        onClick={() => go({ ...talk, editing: q }, true)}
                        className="group flex min-h-11 items-center"
                      >
                        <span className="pressable inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-white px-3 text-[13px] font-medium whitespace-nowrap group-hover:border-brand-black">
                          {label}
                          <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : null}
            {wish ? <p className="mb-2.5 text-xs text-muted-foreground">Picked by AI from this menu. Ask staff about allergies.</p> : null}
            {pair ? (
              <PairCard
                pair={pair}
                onOpen={open}
                onAdd={
                  ordering
                    ? () => {
                        if (!ordering.add([pair.drink, pair.bite])) return
                        onClose()
                        ordering.openBag()
                      }
                    : null
                }
              />
            ) : picks.length ? (
              <ul className="flex flex-col gap-2.5">
                {picks.map((item, i) => (
                  <PickCard key={item.id} item={item} index={i} why={reasons.get(item.id) || whyPicked(item, favourites, answers.taste)} ordering={ordering} onAdd={onAdd} onOpen={open} />
                ))}
              </ul>
            ) : (
              // The menu changed while the answers were kept.
              <p className="py-6 text-center text-[15px] text-muted-foreground">Those just sold out. Let’s try again.</p>
            )}
            <div className="sticky bottom-0 z-10 -mx-5 mt-1 flex gap-2 bg-white px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={() => go(FRESH, true)} className={cn(FOOT, "bg-muted")}>
                Start over
              </button>
              {pairs.length > 1 || ranked.length > 3 ? (
                <button type="button" onClick={() => go({ ...talk, turn: turn + 1 })} className={cn(FOOT, "bg-brand-black text-white")}>
                  {pair ? "Another pair" : "Show others"}
                </button>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/** One mood: the name and how much there is; `photo`: under a picture of a dish from it, else beside an icon. */
function MoodTile({
  option,
  photo,
  lit,
  onPick,
}: {
  option: Option
  photo: boolean
  lit: boolean
  onPick: () => void
}) {
  const Icon = option.icon ?? UtensilsIcon
  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(
        "pressable flex h-full w-full overflow-hidden rounded-2xl border text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        photo ? "flex-col" : "min-h-14 items-center pl-3",
        lit ? "border-brand-lime bg-brand-lime" : "bg-white hover:border-brand-black",
      )}
    >
      <span className={cn("grid shrink-0 place-items-center overflow-hidden", photo && "h-18 w-full bg-muted")}>
        {option.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
          <img
            src={cldUrl(option.photo, { width: 400, height: 144 })}
            alt=""
            width={200}
            height={72}
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <Icon className={photo ? "size-6 text-muted-foreground/60" : "size-5"} aria-hidden />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col px-3 py-2.5">
        <span className="line-clamp-2 font-heading text-[15px] leading-5 font-semibold break-words">{option.label}</span>
        <span className={cn("text-xs tabular-nums", !lit && "text-muted-foreground")}>
          {option.answer.combo ? "A pair" : unit(option)}
        </span>
      </span>
    </button>
  )
}

/** A suggestion and why; the first one large, with its photo and description. */
function PickCard({
  item,
  index,
  why,
  ordering,
  onAdd,
  onOpen,
}: {
  item: MenuItem
  index: number
  why: string
  ordering: MenuOrdering | undefined
  onAdd: QuickAdd
  onOpen: (item: MenuItem) => void
}) {
  const large = index === 0 && item.imageUrl !== null
  return (
    <li
      style={{ "--i": index } as CSSProperties}
      className="slide-in relative overflow-hidden rounded-2xl border bg-white transition-colors hover:border-input"
    >
      {large ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
        <img
          src={cldUrl(item.imageUrl!, { width: 800, height: 288 })}
          alt=""
          width={400}
          height={144}
          decoding="async"
          className="h-36 w-full bg-muted object-cover"
        />
      ) : null}
      <div className={cn("flex items-center gap-3", large ? "px-3.5 py-3" : "p-2.5")}>
        {large ? null : <Thumb item={item} className="size-16" />}
        <span className="min-w-0 flex-1">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => onOpen(item)}
            className="line-clamp-2 text-left font-heading leading-[1.375rem] font-semibold break-words outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
          >
            {item.name}
          </button>
          {large && item.description ? (
            <span className="line-clamp-2 text-[13px] leading-[1.1875rem] text-muted-foreground">{item.description}</span>
          ) : null}
          <span className="block text-[13px] font-medium tabular-nums">{formatMoney(item.priceMinor, item.currency)}</span>
          {why ? <span className="block text-xs text-muted-foreground">{why}</span> : null}
        </span>
        {ordering ? (
          <AddButton item={item} ordering={ordering} onAdd={onAdd} className="relative" />
        ) : (
          <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        )}
      </div>
    </li>
  )
}

function PairCard({ pair, onOpen, onAdd }: { pair: Pair<MenuItem>; onOpen: (item: MenuItem) => void; onAdd: (() => void) | null }) {
  const total = formatMoney(pair.totalMinor, pair.drink.currency)
  return (
    <div className="slide-in flex flex-col gap-3 rounded-2xl border bg-muted p-3.5">
      <p className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-brand-lime px-2 py-0.5 text-xs font-medium text-brand-black">Drink + bite</span>
        <span className="font-heading font-semibold tabular-nums">{total}</span>
      </p>
      {[pair.drink, pair.bite].map((d) => (
        <button
          key={d.id}
          type="button"
          aria-haspopup="dialog"
          onClick={() => onOpen(d)}
          className="pressable flex w-full items-center gap-3 rounded-xl bg-white p-2 text-left"
        >
          <Thumb item={d} />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-heading text-[15px] leading-5 font-semibold break-words">{d.name}</span>
            <span className="block text-xs text-muted-foreground tabular-nums">{formatMoney(d.priceMinor, d.currency)}</span>
          </span>
          <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      ))}
      {onAdd ? (
        <button type="button" onClick={onAdd} className="pressable h-12 w-full rounded-full bg-brand-lime px-4 text-[15px] font-semibold text-brand-black tabular-nums">
          Add both · {total}
        </button>
      ) : null}
    </div>
  )
}
