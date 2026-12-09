"use client"

import { useEffect, useRef, useState, useTransition, type KeyboardEvent, type ReactNode } from "react"
import {
  CameraIcon,
  CheckIcon,
  CopyIcon,
  EllipsisIcon,
  FlameIcon,
  ImageIcon,
  Loader2Icon,
  PlusIcon,
  TimerIcon,
  Trash2Icon,
  UtensilsIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { describedBy, FormField } from "@/components/form-field"
import { useImageUpload } from "@/components/image-upload"
import { useRequestId } from "@/lib/use-request-id"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogCancel,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { minorToMajorInput } from "@/lib/money"
import { saveItem } from "../actions"
import type { MenuItem } from "../queries"
import { MENU_TAGS, TAG_LABEL, type MenuTag } from "../tags"
import { FEATURED_BADGES, FEATURED_BADGE_LABELS, MAX_FEATURED, type FeaturedBadge } from "../featured"

const NAME_MAX = 80
const DESCRIPTION_MAX = 500
const QUICK_DISCOUNTS = [10, 15, 20, 25]
const REGULAR_PRICE_HINT = "Shown struck through next to the price. Leave empty when there's no discount."

/** Below the sm breakpoint the dialog is a bottom sheet with its own confirm bar and menus. */
const isPhone = () => !window.matchMedia("(min-width: 640px)").matches

/** One labelled switch, shown as a tappable option card (used by the category editor). */
export function OptionRow({
  icon,
  title,
  body,
  checked,
  onChange,
  compact = false,
}: {
  icon: ReactNode
  title: string
  body: string
  checked: boolean
  onChange: (value: boolean) => void
  /** Smaller switch; tinted only while on (neutral grey when off). */
  compact?: boolean
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors",
        checked ? "border-brand-black/15 bg-brand-lime/15" : compact ? "bg-muted/40 hover:bg-muted/60" : "bg-white hover:bg-muted/50",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full",
          checked ? "bg-brand-black text-brand-lime" : "bg-muted text-muted-foreground",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{body}</span>
      </span>
      <Switch
        size={compact ? "compact" : "default"}
        checked={checked}
        onCheckedChange={onChange}
        aria-label={title}
        className="mt-1"
      />
    </label>
  )
}

/** Small divider heading inside the form (sentence case on phones, uppercase eyebrow on desktop). */
function Divider({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 pt-1">
      <h3
        id={id}
        className="shrink-0 text-[0.8125rem] font-semibold text-muted-foreground lg:text-xs lg:tracking-wide lg:uppercase"
      >
        {children}
      </h3>
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  )
}

/** Characters used, shown only from 80% of the limit (the field stops at the limit). */
function Counter({ value, max, className }: { value: number; max: number; className?: string }) {
  if (value < max * 0.8) return null
  return (
    <p aria-live="polite" className={cn("text-right text-xs text-muted-foreground tabular-nums", className)}>
      {value}/{max}
    </p>
  )
}

/** Red asterisk after a required field's label (phones; the field keeps `required`). */
function Required() {
  return (
    <span aria-hidden className="ms-0.5 text-destructive sm:hidden">
      *
    </span>
  )
}

/** Phones drop the "(optional)" suffix: the asterisks mark what's needed. */
function Optional() {
  return <span className="max-sm:hidden"> (optional)</span>
}

const DESCRIPTION_HINT = "What's in it, how it's cooked, how spicy it is."

/** Input with a small icon or currency code inside on the left. */
function Adorned({ adornment, children }: { adornment: ReactNode; children: ReactNode }) {
  return (
    <div className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 flex -translate-y-1/2 items-center text-xs font-medium text-muted-foreground [&_svg]:size-4"
      >
        {adornment}
      </span>
      {children}
    </div>
  )
}

/** Digits and one dot (a price as typed). */
function priceInput(value: string) {
  const [whole, ...rest] = value.replace(/[^\d.]/g, "").split(".")
  return rest.length ? `${whole}.${rest.join("")}` : whole
}

function amount(value: string) {
  const n = Number.parseFloat(value)
  return Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Square photo tile. Phones: tapping opens a menu (Take photo / Choose from library / Remove photo).
 * 640px+: tapping opens the file picker; a small X removes the photo.
 */
function PhotoTile({
  restaurantId,
  value,
  onChange,
}: {
  restaurantId: string
  value: string | null
  onChange: (url: string | null) => void
}) {
  const upload = useImageUpload({ restaurantId, kind: "menu", onChange, inputHidden: true })
  return (
    <div className="space-y-1">
      {upload.input}
      <div className="relative size-[4.5rem] sm:size-28">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              id="item-photo"
              type="button"
              // 640px+: no menu; a tap (or Enter/Space) opens the file picker straight away.
              onPointerDown={(e) => {
                if (!isPhone()) e.preventDefault()
              }}
              onKeyDown={(e) => {
                if (!isPhone() && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault()
                  upload.pick()
                }
              }}
              onClick={() => {
                if (!isPhone()) upload.pick()
              }}
              disabled={upload.busy}
              aria-label={value ? "Change photo" : "Add photo (optional)"}
              className="pressable group relative grid size-full place-items-center overflow-hidden rounded-2xl border-2 border-dashed bg-muted/50 text-muted-foreground transition-colors hover:border-brand-black/30 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {value ? (
                // eslint-disable-next-line @next/next/no-img-element -- preview of the uploaded photo
                <img src={value} alt="" className="size-full object-cover" />
              ) : (
                <span className="flex flex-col items-center gap-1 text-xs font-medium">
                  <CameraIcon className="size-5" aria-hidden />
                  <span className="max-sm:sr-only">Add photo</span>
                </span>
              )}
              {upload.busy ? (
                <span className="absolute inset-0 grid place-items-center bg-white/70">
                  <Loader2Icon className="size-5 animate-spin" aria-hidden />
                </span>
              ) : null}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-52">
            <DropdownMenuItem className="min-h-11" onSelect={upload.pickCamera}>
              <CameraIcon aria-hidden /> Take photo
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onSelect={upload.pick}>
              <ImageIcon aria-hidden /> Choose from library
            </DropdownMenuItem>
            {value ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" className="min-h-11" onSelect={() => onChange(null)}>
                  <Trash2Icon aria-hidden /> Remove photo
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
        {/* Phones: camera badge says "tap to change". */}
        <span
          aria-hidden
          className="pointer-events-none absolute -end-1 -bottom-1 grid size-7 place-items-center rounded-full bg-brand-black text-white ring-2 ring-background sm:hidden"
        >
          <CameraIcon className="size-3.5" />
        </span>
        {value && !upload.busy ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remove photo"
            className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-brand-black text-white shadow max-sm:hidden"
          >
            <XIcon className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
      {upload.error ? (
        <p role="alert" className="max-w-28 text-xs text-destructive">
          {upload.error}
        </p>
      ) : null}
    </div>
  )
}

type Status = "available" | "soldout" | "hidden"
const STATUSES: { value: Status; label: string; dot: string; hint: string }[] = [
  // V1 has no ordering, so the hint says "see", not "order".
  { value: "available", label: "Available", dot: "bg-emerald-500", hint: "Guests can see it on your menu." },
  { value: "soldout", label: "Sold out", dot: "bg-amber-500", hint: "Shown on the menu with a “Sold out” label." },
  { value: "hidden", label: "Hidden", dot: "bg-muted-foreground/60", hint: "Not shown to guests." },
]

/** Available / Sold out / Hidden as one radio group (roving tabindex, arrows wrap). */
function StatusControl({ value, onChange }: { value: Status; onChange: (value: Status) => void }) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const current = STATUSES.find((s) => s.value === value) ?? STATUSES[0]

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const forward = e.key === "ArrowRight" || e.key === "ArrowDown"
    const back = e.key === "ArrowLeft" || e.key === "ArrowUp"
    if (!forward && !back) return
    e.preventDefault()
    // Left/right follow the screen: in RTL, ArrowLeft is the next segment.
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl"
    const horizontal = e.key === "ArrowLeft" || e.key === "ArrowRight"
    const step = (forward ? 1 : -1) * (rtl && horizontal ? -1 : 1)
    const next = (index + step + STATUSES.length) % STATUSES.length
    onChange(STATUSES[next].value)
    buttons.current[next]?.focus()
  }

  return (
    <div className="space-y-2">
      <p id="item-status-label" className="text-sm font-medium">
        Status
      </p>
      <div
        role="radiogroup"
        aria-labelledby="item-status-label"
        aria-describedby="item-status-hint"
        className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
      >
        {STATUSES.map((s, i) => {
          const on = s.value === value
          return (
            <button
              key={s.value}
              ref={(el) => {
                buttons.current[i] = el
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(s.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "relative hit-target inline-flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
                on ? "bg-white text-brand-black shadow-[0_0_0_1px_var(--color-brand-black)]" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", s.dot)} />
              <span className="truncate">{s.label}</span>
            </button>
          )
        })}
      </div>
      <p id="item-status-hint" className="text-xs text-muted-foreground">
        {current.hint}
      </p>
    </div>
  )
}

type Confirm = { kind: "discard"; then?: () => void } | { kind: "delete" } | null

export function ItemDialog({
  restaurantId,
  categories,
  defaultCategoryId,
  item,
  currency,
  trigger,
  open: openProp,
  onOpenChange,
  focus,
  onDuplicate,
  onDelete,
}: {
  /** Field to focus on open ("photo": the photo tile, e.g. from a row's empty photo). */
  focus?: "photo"
  restaurantId: string
  categories: { id: string; name: string }[]
  /** New items start here; read again each time the pop-up opens (unless a draft is in progress). */
  defaultCategoryId: string
  item?: MenuItem
  currency: string
  trigger?: ReactNode
  /** Controlled mode (no trigger): the parent opens and closes the pop-up. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Phones' "More actions" menu (editing only): the editor's existing duplicate and delete. */
  onDuplicate?: () => void
  onDelete?: () => void
}) {
  const [openState, setOpenState] = useState(false)
  const open = openProp ?? openState
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? defaultCategoryId)
  const [imageUrl, setImageUrl] = useState<string | null>(item?.imageUrl ?? null)
  const [name, setName] = useState(item?.name ?? "")
  const [price, setPrice] = useState(item ? minorToMajorInput(item.priceMinor) : "")
  const [regularPrice, setRegularPrice] = useState(item?.regularPriceMinor ? minorToMajorInput(item.regularPriceMinor) : "")
  const [description, setDescription] = useState(item?.description ?? "")
  const [isAvailable, setIsAvailable] = useState(item?.isAvailable ?? true)
  const [isVisible, setIsVisible] = useState(item?.isVisible ?? true)
  const [isFeatured, setIsFeatured] = useState(item?.isFeatured ?? false)
  const [featuredBadge, setFeaturedBadge] = useState<FeaturedBadge | null>(item?.featuredBadge ?? null)
  const [servingSize, setServingSize] = useState(item?.servingSize ?? "")
  const [prepMinutes, setPrepMinutes] = useState(item?.prepMinutes?.toString() ?? "")
  const [calories, setCalories] = useState(item?.caloriesKcal?.toString() ?? "")
  const [tags, setTags] = useState<MenuTag[]>(item?.tags ?? [])
  const [errors, setErrors] = useState<Record<string, string>>({})
  /** Phones: the footer turns into a confirm bar (discard edits / delete item). */
  const [confirm, setConfirm] = useState<Confirm>(null)
  const confirmFirst = useRef<HTMLButtonElement>(null)
  // The optional details start folded unless one is already set.
  const [moreOpen, setMoreOpen] = useState(
    Boolean(item?.servingSize || item?.prepMinutes || (item?.caloriesKcal ?? null) !== null),
  )
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const nameRef = useRef<HTMLInputElement>(null)
  const dirty =
    categoryId !== (item?.categoryId ?? defaultCategoryId) ||
    imageUrl !== (item?.imageUrl ?? null) ||
    name !== (item?.name ?? "") ||
    price !== (item ? minorToMajorInput(item.priceMinor) : "") ||
    regularPrice !== (item?.regularPriceMinor ? minorToMajorInput(item.regularPriceMinor) : "") ||
    description !== (item?.description ?? "") ||
    isAvailable !== (item?.isAvailable ?? true) ||
    isVisible !== (item?.isVisible ?? true) ||
    isFeatured !== (item?.isFeatured ?? false) ||
    (isFeatured && featuredBadge !== (item?.featuredBadge ?? null)) ||
    servingSize !== (item?.servingSize ?? "") ||
    prepMinutes !== (item?.prepMinutes?.toString() ?? "") ||
    calories !== (item?.caloriesKcal?.toString() ?? "") ||
    [...tags].sort().join() !== [...(item?.tags ?? [])].sort().join()
  /** Set by "Add & add another": keep the pop-up open for the next item after saving. */
  const addAnother = useRef(false)

  const status: Status = !isVisible ? "hidden" : !isAvailable ? "soldout" : "available"
  function setStatus(next: Status) {
    if (next === "hidden") return setIsVisible(false)
    setIsVisible(true)
    setIsAvailable(next === "available")
  }

  // Discount: percent off when the "was" price is above the price.
  const priceAmount = amount(price)
  const wasAmount = amount(regularPrice)
  const percent = priceAmount && wasAmount && wasAmount > priceAmount ? Math.round((1 - priceAmount / wasAmount) * 100) : null
  const wasError =
    regularPrice.trim() && (wasAmount === null || (priceAmount !== null && wasAmount <= priceAmount))
      ? "Was price must be higher than the price."
      : undefined
  const wasMessage = errors.regularPrice ?? wasError
  const discountBase = wasAmount ?? priceAmount

  function applyDiscount(p: number) {
    if (discountBase === null) return
    setRegularPrice(String(Math.round(discountBase)))
    setPrice(String(Math.round(discountBase * (1 - p / 100))))
  }

  function clearDiscount() {
    setPrice(regularPrice)
    setRegularPrice("")
  }

  // Move focus into the confirm bar when it appears.
  useEffect(() => {
    if (confirm) confirmFirst.current?.focus()
  }, [confirm])

  function setOpen(next: boolean) {
    // A new item opened afresh lands in the category the owner is looking at.
    if (next && !item && !dirty) setCategoryId(defaultCategoryId)
    if (!next) setConfirm(null)
    if (openProp === undefined) setOpenState(next)
    onOpenChange?.(next)
  }

  function resetForNewItem() {
    // Category stays, so a run of items lands in the same category.
    setImageUrl(null)
    setName("")
    setPrice("")
    setRegularPrice("")
    setDescription("")
    setIsAvailable(true)
    setIsVisible(true)
    setIsFeatured(false)
    setFeaturedBadge(null)
    setServingSize("")
    setPrepMinutes("")
    setCalories("")
    setTags([])
    setMoreOpen(false)
  }

  /** Back to the values the pop-up opened with (after "Discard"). */
  function resetToInitial() {
    setErrors({})
    if (!item) {
      resetForNewItem()
      setCategoryId(defaultCategoryId)
      return
    }
    setCategoryId(item.categoryId)
    setImageUrl(item.imageUrl ?? null)
    setName(item.name)
    setPrice(minorToMajorInput(item.priceMinor))
    setRegularPrice(item.regularPriceMinor ? minorToMajorInput(item.regularPriceMinor) : "")
    setDescription(item.description ?? "")
    setIsAvailable(item.isAvailable)
    setIsVisible(item.isVisible)
    setIsFeatured(item.isFeatured)
    setFeaturedBadge(item.featuredBadge)
    setServingSize(item.servingSize ?? "")
    setPrepMinutes(item.prepMinutes?.toString() ?? "")
    setCalories(item.caloriesKcal?.toString() ?? "")
    setTags(item.tags)
  }

  /** Cancel / Escape / tap outside on a dirty form: phones get the confirm bar ("Keep editing" hides it). */
  function onDirtyClose() {
    if (!isPhone()) return false
    setConfirm((c) => c ?? { kind: "discard" })
    return true
  }

  function confirmAction() {
    const current = confirm
    setConfirm(null)
    if (current?.kind === "delete") {
      onDelete?.()
      return
    }
    resetToInitial()
    setOpen(false)
    current?.then?.()
  }

  function openDetails() {
    setMoreOpen(true)
    requestAnimationFrame(() => document.getElementById("item-serving")?.focus())
  }

  function focusFirstInvalid() {
    // Once the errors have rendered.
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>("[data-slot=dialog-content] [aria-invalid=true]")?.focus(),
    )
  }

  function onSubmit() {
    const again = addAnother.current
    addAnother.current = false
    // Checks that need no server: empty name or price, a "was" price that isn't higher.
    const local: Record<string, string> = {}
    if (!name.trim()) local.name = "Give the item a name."
    if (!price.trim()) local.price = "Enter the price."
    if (wasError) local.regularPrice = wasError
    if (Object.keys(local).length) {
      setErrors(local)
      // The form action runs in a transition, so the errors may not have rendered yet: focus by id.
      const first = local.name ? "item-name" : local.price ? "item-price" : "item-regular-price"
      document.getElementById(first)?.focus()
      return
    }
    startTransition(async () => {
      const result = await saveItem({
        restaurantId,
        requestId: request.current(),
        itemId: item?.id,
        categoryId,
        name,
        description,
        price,
        regularPrice,
        servingSize,
        prepMinutes,
        calories,
        // Sizes are off in the UI for now (the backend still supports them): always one price.
        variants: [],
        imageUrl: imageUrl ?? "",
        isAvailable,
        isVisible,
        isFeatured,
        featuredBadge: isFeatured ? featuredBadge : null,
        tags,
      })
      if (result.ok) {
        request.next()
        setErrors({})
        if (item) {
          toast.success(result.message ?? "Saved.")
          setOpen(false)
        } else if (again) {
          toast.success(`Added ${name.trim()}. Add the next one.`)
          resetForNewItem()
          requestAnimationFrame(() => nameRef.current?.focus())
        } else {
          toast.success(result.message ?? "Saved.")
          setOpen(false)
          resetForNewItem()
        }
      } else {
        const fieldErrors = result.fieldErrors ?? {}
        setErrors(fieldErrors)
        if (fieldErrors.servingSize || fieldErrors.prepMinutes || fieldErrors.calories) setMoreOpen(true)
        focusFirstInvalid()
        toast.error(result.error)
      }
    })
  }

  /** Typing in a field clears its error. */
  function clearError(field: string) {
    if (!errors[field]) return
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const hasMenu = Boolean(item && (onDuplicate || onDelete))
  const SAVE_PHONE =
    "max-sm:h-12 max-sm:rounded-xl max-sm:border-[1.5px] max-sm:border-brand-black max-sm:bg-brand-lime max-sm:font-bold max-sm:text-brand-black max-sm:hover:bg-brand-lime/80"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent
        // Tablet and desktop: start in Name. Phones keep the default (header Cancel), so the keyboard
        // doesn't cover the form.
        onOpenAutoFocus={(e) => {
          if (focus === "photo") {
            e.preventDefault()
            document.getElementById("item-photo")?.focus()
            return
          }
          if (isPhone()) return
          e.preventDefault()
          nameRef.current?.focus()
        }}
        dirty={dirty}
        onDirtyClose={onDirtyClose}
        phoneCancel={false}
        // Sections pad themselves; the footer carries the bottom safe area on phones.
        className="gap-0 p-0 sm:max-h-[94dvh] sm:max-w-xl sm:p-0"
      >
        {/* Phones: a sticky bar [Cancel | title | ⋯] that stays put while the form scrolls. */}
        <DialogHeader className="px-5 pt-6 pb-1 max-sm:sticky max-sm:top-0 max-sm:z-20 max-sm:grid max-sm:h-[3.75rem] max-sm:grid-cols-[5.5rem_minmax(0,1fr)_5.5rem] max-sm:items-end max-sm:gap-0 max-sm:border-b max-sm:bg-background max-sm:px-1 max-sm:pt-0 max-sm:pb-1 sm:px-6 sm:pt-5 sm:pr-14">
          <DialogCancel
            variant="ghost"
            className="h-11 justify-self-start rounded-xl px-3 text-base font-medium sm:hidden"
          >
            Cancel
          </DialogCancel>
          <DialogTitle className="max-sm:truncate max-sm:px-0 max-sm:leading-[2.75rem] sm:font-heading sm:text-xl">
            {item ? "Edit item" : "Add item"}
          </DialogTitle>
          <DialogDescription className="max-sm:sr-only">
            Only a name and price are needed. Everything else is optional.
          </DialogDescription>
          {hasMenu ? (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="More actions"
                  className="size-11 justify-self-end rounded-xl sm:hidden"
                >
                  <EllipsisIcon className="size-5" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-48">
                {onDuplicate ? (
                  <DropdownMenuItem
                    className="min-h-11"
                    // Duplicating copies the saved item: unsaved edits are confirmed first.
                    onSelect={() => (dirty ? setConfirm({ kind: "discard", then: onDuplicate }) : onDuplicate())}
                  >
                    <CopyIcon aria-hidden /> Duplicate item
                  </DropdownMenuItem>
                ) : null}
                {onDelete ? (
                  <DropdownMenuItem variant="destructive" className="min-h-11" onSelect={() => setConfirm({ kind: "delete" })}>
                    <Trash2Icon aria-hidden /> Delete item…
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </DialogHeader>

        {/* min-w-0: the dialog is a grid, and the scrolling % row would otherwise widen its column. */}
        <form action={onSubmit} noValidate className="min-w-0">
          <div className="flex flex-col gap-3.5 px-5 pt-4 pb-5 sm:gap-4 sm:px-6">
            {/* Photo beside name (and, 640px+, category). */}
            <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-end gap-x-4 gap-y-3.5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start sm:gap-y-3">
              <div className="sm:row-span-2">
                <PhotoTile restaurantId={restaurantId} value={imageUrl} onChange={setImageUrl} />
              </div>
              <div className="min-w-0 sm:self-start">
                <FormField
                  id="item-name"
                  label={
                    <>
                      Name
                      <Required />
                    </>
                  }
                  error={errors.name}
                >
                  <Input
                    ref={nameRef}
                    id="item-name"
                    name="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      clearError("name")
                    }}
                    placeholder="e.g. Chicken Karahi"
                    maxLength={NAME_MAX}
                    required
                    autoCapitalize="words"
                    autoComplete="off"
                    enterKeyHint="next"
                    className="h-11 max-sm:text-base"
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={describedBy("item-name", errors.name)}
                  />
                </FormField>
              </div>
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <FormField id="item-category" label="Category" error={errors.categoryId}>
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger id="item-category" className="w-full data-[size=default]:h-11 max-sm:text-base">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>
            </div>

            {/* Price | Was price, then quick discounts. */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
                <FormField
                  id="item-price"
                  label={
                    <>
                      Price<span className="max-sm:hidden"> ({currency})</span>
                      <Required />
                    </>
                  }
                  error={errors.price}
                >
                  <Adorned adornment={currency}>
                    <Input
                      id="item-price"
                      name="price"
                      inputMode="decimal"
                      enterKeyHint="next"
                      placeholder="650"
                      value={price}
                      onChange={(e) => {
                        setPrice(priceInput(e.target.value))
                        clearError("price")
                      }}
                      required
                      className="h-11 pl-12 tabular-nums max-sm:text-base"
                      aria-invalid={errors.price ? true : undefined}
                      aria-describedby={describedBy("item-price", errors.price)}
                    />
                  </Adorned>
                </FormField>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="item-regular-price">Was price</Label>
                    {percent !== null ? (
                      <span className="rounded-full border border-brand-black bg-brand-lime px-1.5 text-[11px] leading-4 font-bold text-brand-black tabular-nums">
                        <span aria-hidden>−{percent}%</span>
                        <span className="sr-only">{percent}% off</span>
                      </span>
                    ) : null}
                  </div>
                  <Adorned adornment={currency}>
                    <Input
                      id="item-regular-price"
                      inputMode="decimal"
                      enterKeyHint="next"
                      placeholder="e.g. 1445"
                      value={regularPrice}
                      onChange={(e) => {
                        setRegularPrice(priceInput(e.target.value))
                        clearError("regularPrice")
                      }}
                      className="h-11 pl-12 tabular-nums max-sm:text-base"
                      aria-invalid={wasMessage ? true : undefined}
                      aria-describedby={wasMessage ? "item-regular-price-error" : "item-regular-price-hint"}
                    />
                  </Adorned>
                  {wasMessage ? (
                    <p id="item-regular-price-error" role="alert" className="text-xs text-destructive">
                      {wasMessage}
                    </p>
                  ) : (
                    <p id="item-regular-price-hint" className="text-xs text-muted-foreground max-sm:sr-only">
                      {REGULAR_PRICE_HINT}
                    </p>
                  )}
                </div>
              </div>

              {/* One scrolling row; py-1 keeps the 44px tap areas inside the scroller. */}
              <div
                role="group"
                aria-label="Quick discount"
                className="no-scrollbar -mx-5 flex items-center gap-1.5 overflow-x-auto px-5 py-1 sm:-mx-6 sm:px-6"
              >
                <span className="shrink-0 pe-1 text-xs font-medium text-muted-foreground">% off</span>
                {QUICK_DISCOUNTS.map((p) => {
                  const on = percent === p
                  const off = discountBase === null
                  return (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={on}
                      aria-disabled={off || undefined}
                      onClick={() => applyDiscount(p)}
                      className={cn(
                        "pressable relative hit-target inline-flex h-8 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
                        on ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
                        off && "cursor-not-allowed opacity-40 hover:bg-white",
                      )}
                    >
                      {p}%
                    </button>
                  )
                })}
                {regularPrice ? (
                  <button
                    type="button"
                    onClick={clearDiscount}
                    className="relative hit-target ms-1 inline-flex h-8 shrink-0 items-center rounded-lg px-2 text-[13px] font-semibold text-brand-black underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </div>

            <div className="relative">
              <FormField
                id="item-description"
                label={
                  <>
                    Description
                    <Optional />
                  </>
                }
                hint={DESCRIPTION_HINT}
                hintClassName="max-sm:sr-only"
                error={errors.description}
              >
                <Textarea
                  id="item-description"
                  name="description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Slow-cooked with tomatoes, ginger and green chillies"
                  maxLength={DESCRIPTION_MAX}
                  className="min-h-20 max-sm:min-h-[4.5rem] max-sm:text-base"
                  aria-invalid={errors.description ? true : undefined}
                  aria-describedby={describedBy("item-description", errors.description, DESCRIPTION_HINT)}
                />
                <Counter value={description.length} max={DESCRIPTION_MAX} className="max-sm:hidden" />
              </FormField>
              {/* Phones: the counter sits at the end of the label row. */}
              <Counter value={description.length} max={DESCRIPTION_MAX} className="absolute end-0 top-0 leading-5 sm:hidden" />
            </div>

            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium">
                Tags
                <Optional />
              </legend>
              <div className="flex flex-wrap gap-2">
                {MENU_TAGS.map((tag) => {
                  const on = tags.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTags((t) => (on ? t.filter((x) => x !== tag) : [...t, tag]))}
                      className={cn(
                        "pressable relative hit-target inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-auto sm:min-h-10 sm:px-4",
                        on ? "border-brand-black bg-brand-black text-white" : "bg-white text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {on ? <CheckIcon className="size-4" aria-hidden /> : null}
                      {TAG_LABEL[tag]}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            {moreOpen ? null : (
              <button
                type="button"
                onClick={openDetails}
                aria-controls="item-more-section"
                aria-expanded={false}
                className="pressable flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-dashed bg-white px-4 text-sm font-medium text-muted-foreground hover:border-brand-black/30 hover:text-foreground sm:min-h-12"
              >
                <PlusIcon className="size-4" aria-hidden /> Serving, prep time, calories
              </button>
            )}

            <section id="item-more-section" aria-labelledby="item-more" hidden={!moreOpen} className="space-y-3">
              <Divider id="item-more">More details · optional</Divider>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 [&>*]:min-w-0">
                <div className="col-span-2 sm:col-span-1">
                  <FormField id="item-serving" label="Serving size" error={errors.servingSize}>
                    <Adorned adornment={<UtensilsIcon />}>
                      <Input
                        id="item-serving"
                        value={servingSize}
                        onChange={(e) => setServingSize(e.target.value)}
                        placeholder="Serves 2"
                        maxLength={40}
                        className="h-11 pl-9 max-sm:text-base"
                        aria-invalid={errors.servingSize ? true : undefined}
                        aria-describedby={describedBy("item-serving", errors.servingSize)}
                      />
                    </Adorned>
                  </FormField>
                </div>
                <FormField id="item-prep" label="Prep time (min)" error={errors.prepMinutes}>
                  <Adorned adornment={<TimerIcon />}>
                    <Input
                      id="item-prep"
                      value={prepMinutes}
                      onChange={(e) => setPrepMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))}
                      inputMode="numeric"
                      placeholder="15"
                      className="h-11 pl-9 tabular-nums max-sm:text-base"
                      aria-invalid={errors.prepMinutes ? true : undefined}
                      aria-describedby={describedBy("item-prep", errors.prepMinutes)}
                    />
                  </Adorned>
                </FormField>
                <FormField id="item-calories" label="Calories (kcal)" error={errors.calories}>
                  <Adorned adornment={<FlameIcon />}>
                    <Input
                      id="item-calories"
                      value={calories}
                      onChange={(e) => setCalories(e.target.value.replace(/\D/g, "").slice(0, 5))}
                      inputMode="numeric"
                      placeholder="450"
                      className="h-11 pl-9 tabular-nums max-sm:text-base"
                      aria-invalid={errors.calories ? true : undefined}
                      aria-describedby={describedBy("item-calories", errors.calories)}
                    />
                  </Adorned>
                </FormField>
              </div>
            </section>

            <section aria-labelledby="item-visibility" className="space-y-3">
              <div className="max-sm:hidden">
                <Divider id="item-visibility">Visibility</Divider>
              </div>
              <StatusControl value={status} onChange={setStatus} />
              <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2.5 hover:bg-muted/40">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">Featured</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    On your profile page and top of the menu (up to {MAX_FEATURED})
                  </span>
                </span>
                <Switch size="compact" checked={isFeatured} onCheckedChange={setIsFeatured} aria-label="Featured" />
              </label>
              {errors.isFeatured ? (
                <p role="alert" className="px-1 text-xs text-destructive">
                  {errors.isFeatured}
                </p>
              ) : null}
              {isFeatured ? (
                <fieldset className="space-y-2">
                  <legend className="px-1 text-xs font-semibold text-muted-foreground">Label on the card</legend>
                  <div className="flex flex-wrap gap-2">
                    {([null, ...FEATURED_BADGES] as const).map((badge) => {
                      const selected = featuredBadge === badge
                      return (
                        <button
                          key={badge ?? "none"}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setFeaturedBadge(badge)}
                          className={cn(
                            "pressable inline-flex h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors",
                            selected
                              ? "border-brand-black bg-brand-black text-white"
                              : "bg-white text-foreground hover:bg-muted/40",
                          )}
                        >
                          {badge ? FEATURED_BADGE_LABELS[badge] : "None"}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              ) : null}
            </section>
          </div>

          {confirm ? (
            // Phones only (the confirm bar replaces the footer): discard edits, or delete the item.
            <div
              role="alertdialog"
              aria-labelledby="item-confirm-title"
              className="sticky bottom-0 z-20 space-y-3 border-t bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <p id="item-confirm-title" className="text-sm font-semibold">
                {confirm.kind === "delete"
                  ? `Delete “${item?.name ?? name}”? This can’t be undone.`
                  : "Discard your changes?"}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  ref={confirmFirst}
                  type="button"
                  variant="outline"
                  className="h-12 rounded-xl bg-white"
                  onClick={() => setConfirm(null)}
                >
                  {confirm.kind === "delete" ? "Cancel" : "Keep editing"}
                </Button>
                <Button
                  type="button"
                  className="h-12 rounded-xl bg-destructive font-bold text-white hover:bg-destructive/90"
                  onClick={confirmAction}
                >
                  {confirm.kind === "delete" ? "Delete" : "Discard"}
                </Button>
              </div>
            </div>
          ) : (
            /* Phones: one row, "Add another" (4 parts) beside the primary (5 parts). */
            <DialogFooter className="sticky bottom-0 gap-2 border-t bg-background px-5 py-3 max-sm:mx-0 max-sm:mb-0 max-sm:flex-row max-sm:px-5 max-sm:pt-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] [[data-keyboard=open]_&]:max-sm:pb-3 sm:flex-row sm:justify-end sm:px-6 sm:py-4 sm:[&>*]:flex-none">
              {/* Phones: Cancel is in the header, so the row has room for the primary. */}
              <DialogCancel variant="outline" className="h-11 bg-white max-sm:hidden">
                Cancel
              </DialogCancel>
              {item ? null : (
                // type="button" so Enter in a field still means "Add item" (the form's default button).
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Add and add another"
                  className="h-12 bg-white max-sm:min-w-0 max-sm:flex-[4] max-sm:px-3 sm:h-11"
                  disabled={pending}
                  onClick={(e) => {
                    addAnother.current = true
                    e.currentTarget.form?.requestSubmit()
                  }}
                >
                  <span className="sm:hidden" aria-hidden>
                    Add another
                  </span>
                  <span className="max-sm:hidden" aria-hidden>
                    Add &amp; add another
                  </span>
                </Button>
              )}
              <Button
                type="submit"
                className={cn("h-12 disabled:opacity-40 sm:h-11 max-sm:min-w-0 max-sm:flex-[5]", SAVE_PHONE)}
                disabled={pending}
                onClick={() => {
                  addAnother.current = false
                }}
              >
                {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                {item ? "Save item" : "Add item"}
              </Button>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
