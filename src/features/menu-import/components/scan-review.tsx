"use client"

import { useState } from "react"
import { AlertTriangleIcon, CheckIcon, ChevronDownIcon, ImageIcon, RotateCwIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { MENU_TAGS, TAG_LABEL } from "@/features/menu/tags"
import { acceptItem, countNeedingCheck, idsToCheck, renameCategory, setCategoryIncluded, updateItem } from "../draft-ops"
import { TEXT_LIMITS, type DraftItem, type DraftMenu, type ItemFlag } from "../schema"
import { MenuPhoto, type ScanFile } from "./menu-photo"

const FLAG_TEXT: Record<ItemFlag, string> = {
  missing_price: "Add a price",
  unclear: "Hard to read: check it",
  duplicate: "Appears twice",
  price_outlier: "Check this price",
  sizes_trimmed: "Only 6 sizes kept",
  on_menu: "Already on your menu",
  on_menu_elsewhere: "Already on your menu in another category",
}

/**
 * The draft, one short row per dish: tick, name, price. Tapping the name opens the rest. Wide
 * screens show the page the dish was read from beside the list; smaller ones open it on request.
 */
export function ScanReview({
  menu,
  warnings,
  currency,
  photos,
  failed,
  onRetry,
  checking,
  onChecking,
  onChange,
}: {
  menu: DraftMenu
  warnings: string[]
  currency: string
  photos: ScanFile[]
  failed: { photo: ScanFile; reason: "unreadable" | "not_a_menu" }[]
  onRetry: () => void
  /** Ids shown under "To check", or null for everything. Fixed when opened, so a row stays while typing. */
  checking: ReadonlySet<string> | null
  onChecking: (ids: ReadonlySet<string> | null) => void
  onChange: (menu: DraftMenu) => void
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [page, setPage] = useState<number | undefined>(menu.categories[0]?.items[0]?.page)
  const [viewing, setViewing] = useState<ScanFile | null>(null)
  const otherCurrency = menu.currency && menu.currency !== currency ? menu.currency : null
  const total = menu.categories.reduce((n, c) => n + c.items.length, 0)
  const toCheck = countNeedingCheck(menu)
  const beside = page === undefined ? undefined : photos[page]
  const skipped = menu.categories.reduce((n, c) => n + c.items.filter((i) => !i.include && i.flags.includes("on_menu")).length, 0)
  const categories = checking
    ? menu.categories.map((c) => ({ ...c, items: c.items.filter((i) => checking.has(i.id)) })).filter((c) => c.items.length)
    : menu.categories

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
      <div className="min-w-0 space-y-5">
        {failed.length ? (
          <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-3 text-sm">
            <AlertTriangleIcon className="size-4 shrink-0 text-warning" aria-hidden />
            <p className="min-w-0 flex-1 basis-40">
              {failed.length === 1 ? "1 file was skipped" : `${failed.length} files were skipped`}:{" "}
              {failed.every((f) => f.reason === "not_a_menu") ? "no menu found in it." : "we couldn't read it."} The rest is below.
            </p>
            <Button type="button" variant="outline" className="h-11 bg-white" onClick={onRetry}>
              <RotateCwIcon aria-hidden /> Try again
            </Button>
          </div>
        ) : null}

        {warnings.length || menu.notes.length || otherCurrency || skipped ? (
          <div className="space-y-1 rounded-xl border bg-white p-3 text-sm">
            {skipped ? (
              <p>
                {skipped} {skipped === 1 ? "dish is" : "dishes are"} already on your menu, so we unticked {skipped === 1 ? "it" : "them"}.
              </p>
            ) : null}
            {otherCurrency ? (
              <p>
                The menu shows prices in {otherCurrency}; they&apos;ll be added in {currency}. Check them.
              </p>
            ) : null}
            {warnings.map((w) => (
              <p key={w} className="text-muted-foreground">
                {w}
              </p>
            ))}
            {menu.notes.map((n) => (
              <p key={n} className="text-muted-foreground">
                On the menu: {n}
              </p>
            ))}
          </div>
        ) : null}

        {toCheck || checking ? (
          <div role="group" aria-label="Show" className="flex gap-2">
            <Filter on={!checking} onClick={() => onChecking(null)}>
              All {total}
            </Filter>
            <Filter on={!!checking} onClick={() => onChecking(new Set(idsToCheck(menu)))}>
              To check {toCheck}
            </Filter>
          </div>
        ) : null}

        {checking && !categories.length ? <p className="py-6 text-center text-sm text-muted-foreground">Nothing left to check.</p> : null}

        {categories.map((cat) => {
          const whole = menu.categories.find((c) => c.id === cat.id)!.items
          const ticked = whole.filter((i) => i.include).length
          const photo = photos[cat.items[0]?.page ?? -1]
          return (
            <section key={cat.id} aria-label={cat.name || "Category"} className="space-y-2">
              <div className="flex items-center gap-3 ps-3">
                <Checkbox
                  checked={ticked === whole.length ? true : ticked === 0 ? false : "indeterminate"}
                  onCheckedChange={(v) => onChange(setCategoryIncluded(menu, cat.id, v === true))}
                  aria-label={`Add all of ${cat.name || "this category"}`}
                  className="relative hit-target"
                />
                <Input
                  value={cat.name}
                  maxLength={TEXT_LIMITS.categoryName}
                  aria-label="Category name"
                  className="h-11 min-w-0 flex-1 font-heading font-semibold"
                  onChange={(e) => onChange(renameCategory(menu, cat.id, e.target.value))}
                />
                {photo ? (
                  <Button
                    type="button"
                    variant="outline"
                    aria-label={`Photo of ${cat.name || "this category"}`}
                    className="h-11 shrink-0 bg-white px-3 lg:hidden"
                    onClick={() => setViewing(photo)}
                  >
                    <ImageIcon aria-hidden /> Photo
                  </Button>
                ) : null}
              </div>
              <ul className="divide-y rounded-2xl border bg-white">
                {cat.items.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    currency={currency}
                    open={openId === item.id}
                    onOpen={(next) => setOpenId(next ? item.id : null)}
                    onLook={() => setPage(item.page)}
                    onChange={(patch) => onChange(updateItem(menu, item.id, patch))}
                    onAccept={() => onChange(acceptItem(menu, item.id))}
                  />
                ))}
              </ul>
            </section>
          )
        })}
      </div>

      {beside ? (
        <div className="sticky top-0 max-lg:hidden">
          <MenuPhoto key={beside.id} photo={beside} className="h-[min(34rem,60dvh)]" />
        </div>
      ) : null}

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Your photo</DialogTitle>
            <DialogDescription>Tap the photo to zoom in.</DialogDescription>
          </DialogHeader>
          {viewing ? <MenuPhoto photo={viewing} className="h-[65dvh]" /> : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Filter({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "pressable relative hit-target h-9 rounded-full border px-3.5 text-sm font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        on ? "border-brand-black bg-brand-black text-white" : "bg-white",
      )}
    >
      {children}
    </button>
  )
}

function ItemRow({
  item,
  currency,
  open,
  onOpen,
  onLook,
  onChange,
  onAccept,
}: {
  item: DraftItem
  currency: string
  open: boolean
  onOpen: (open: boolean) => void
  /** The owner is looking at this dish: show its page beside the list. */
  onLook: () => void
  onChange: (patch: Partial<DraftItem>) => void
  onAccept: () => void
}) {
  const label = item.name.trim() || "Unnamed item"
  const details = item.variants.length ? item.variants.map((v) => `${v.label} ${v.price}`).join(" · ") : item.description

  function removeSize(index: number) {
    const rest = item.variants.filter((_, i) => i !== index)
    // One size left is just a price.
    if (rest.length === 1) onChange({ variants: [], price: rest[0]!.price })
    else onChange({ variants: rest })
  }

  return (
    <li className={cn("p-3", !item.include && "bg-muted/40")} onFocusCapture={onLook}>
      <div className="flex items-center gap-3">
        <Checkbox
          checked={item.include}
          onCheckedChange={(v) => onChange({ include: v === true })}
          aria-label={`Add ${label}`}
          className="relative hit-target"
        />
        <button
          type="button"
          aria-expanded={open}
          onClick={() => onOpen(!open)}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="min-w-0 flex-1">
            <span className={cn("block text-sm font-medium break-words", !item.include && "text-muted-foreground")}>{label}</span>
            {details && !open ? <span className="block truncate text-xs text-muted-foreground">{details}</span> : null}
          </span>
          <ChevronDownIcon
            // The smallest phones: the name needs the room.
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform max-[359px]:hidden motion-reduce:transition-none", open && "rotate-180")}
            aria-hidden
          />
        </button>
        {item.variants.length ? null : (
          <PriceInput
            value={item.price}
            currency={currency}
            label={`Price of ${label}`}
            invalid={item.include && item.flags.includes("missing_price")}
            onChange={(price) => onChange({ price })}
          />
        )}
      </div>

      {item.flags.length ? (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 ps-7 text-xs">
          <p className="flex min-w-0 flex-1 basis-40 items-start gap-1.5 font-medium">
            {item.flags.every((f) => f === "on_menu") ? null : (
              <AlertTriangleIcon className="mt-px size-3.5 shrink-0 text-warning" aria-hidden />
            )}
            <span>
              {item.flags.map((f) => FLAG_TEXT[f]).join(" · ")}
              {item.note ? <span className="font-normal text-muted-foreground"> ({item.note})</span> : null}
            </span>
          </p>
          {item.include && item.flags.some((f) => f !== "missing_price" && f !== "on_menu") ? (
            <Button
              type="button"
              variant="outline"
              aria-label={`Looks right: ${label}`}
              className="relative hit-target h-9 rounded-full bg-white px-3 text-xs"
              onClick={onAccept}
            >
              <CheckIcon aria-hidden /> Looks right
            </Button>
          ) : null}
        </div>
      ) : null}

      {open ? (
        <div className="mt-2 space-y-2 sm:ps-7">
          <Input
            value={item.name}
            maxLength={TEXT_LIMITS.itemName}
            aria-label="Item name"
            className="h-11"
            onChange={(e) => onChange({ name: e.target.value })}
          />
          {item.variants.length ? (
            <ul aria-label="Sizes" className="space-y-2">
              {item.variants.map((v, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Input
                    value={v.label}
                    maxLength={TEXT_LIMITS.sizeLabel}
                    aria-label="Size name"
                    className="h-11 min-w-0 flex-1"
                    onChange={(e) =>
                      onChange({ variants: item.variants.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })
                    }
                  />
                  <PriceInput
                    value={v.price}
                    currency={currency}
                    label={`Price of ${v.label || "this size"}`}
                    onChange={(price) => onChange({ variants: item.variants.map((x, j) => (j === i ? { ...x, price } : x)) })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="relative hit-target size-9 shrink-0"
                    aria-label={`Remove size ${v.label}`}
                    onClick={() => removeSize(i)}
                  >
                    <XIcon aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
          <Textarea
            value={item.description}
            maxLength={TEXT_LIMITS.description}
            rows={1}
            placeholder="Description (optional)"
            aria-label="Description"
            className="min-h-11 resize-y"
            onChange={(e) => onChange({ description: e.target.value })}
          />
          <div role="group" aria-label="Tags" className="flex flex-wrap gap-1.5">
            {MENU_TAGS.map((tag) => {
              const on = item.tags.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    onChange({ tags: on ? item.tags.filter((t) => t !== tag) : MENU_TAGS.filter((t) => t === tag || item.tags.includes(t)) })
                  }
                  className={cn(
                    "pressable relative hit-target h-8 rounded-full border px-3 text-[13px] font-medium",
                    on ? "border-brand-black bg-brand-black text-white" : "bg-white",
                  )}
                >
                  {TAG_LABEL[tag]}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}
    </li>
  )
}

function PriceInput({
  value,
  currency,
  label,
  invalid,
  onChange,
}: {
  value: string
  currency: string
  label: string
  invalid?: boolean
  onChange: (value: string) => void
}) {
  return (
    <div className="relative w-26 shrink-0 sm:w-32">
      <span aria-hidden className="pointer-events-none absolute inset-y-0 start-3 grid place-items-center text-xs text-muted-foreground">
        {currency}
      </span>
      <Input
        value={value}
        inputMode="decimal"
        maxLength={14}
        aria-label={label}
        aria-invalid={invalid || undefined}
        className="h-11 ps-12 pe-2 tabular-nums"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
