"use client"

import { useId, useRef, useState, useTransition } from "react"
import { AlertTriangleIcon, CameraIcon, FileTextIcon, ImageIcon, Loader2Icon, ScanTextIcon, Trash2Icon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { MENU_TAGS, TAG_LABEL } from "@/features/menu/tags"
import { applyMenuImportAction } from "../actions"
import {
  countIncluded,
  countNeedingCheck,
  removeItem,
  renameCategory,
  setCategoryIncluded,
  toApplyInput,
  updateItem,
  validateDraft,
} from "../draft-ops"
import { prepareFile } from "../image-prep"
import { IMPORT_LIMITS, TEXT_LIMITS, type DraftItem, type DraftMenu, type ItemFlag, type ScanResponse } from "../schema"

const FLAG_TEXT: Record<ItemFlag, string> = {
  missing_price: "Add a price",
  unclear: "Hard to read: check it",
  duplicate: "Appears twice",
  price_outlier: "Check this price",
  sizes_trimmed: "Only 6 sizes kept",
}

type Step = { kind: "pick" } | { kind: "scanning" } | { kind: "review"; menu: DraftMenu; warnings: string[] }

/**
 * "Scan menu": owners and managers photograph or upload their printed menu, the AI reads it, they
 * check and edit the draft here, then add the ticked items. Add only: nothing on the current menu
 * changes. Photos go to the AI provider only to read them; Mooko doesn't store them.
 */
export function MenuScanDialog({ restaurantId, currency }: { restaurantId: string; currency: string }) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>({ kind: "pick" })
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const [adding, startAdding] = useTransition()
  const abortRef = useRef<AbortController | null>(null)
  const pickRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)

  function reset() {
    abortRef.current?.abort()
    abortRef.current = null
    setStep({ kind: "pick" })
    setFiles([])
    setError(null)
    setProblems([])
  }

  function onOpenChange(next: boolean) {
    setOpen(next)
    if (!next) reset()
  }

  function addFiles(list: FileList | null) {
    if (!list?.length) return
    setError(null)
    const next = [...files, ...Array.from(list)]
    if (next.length > IMPORT_LIMITS.maxFiles) setError(`Add up to ${IMPORT_LIMITS.maxFiles} files at a time.`)
    setFiles(next.slice(0, IMPORT_LIMITS.maxFiles))
  }

  async function scan() {
    setError(null)
    setStep({ kind: "scanning" })
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const prepared = await Promise.all(files.map(prepareFile))
      if (prepared.reduce((n, f) => n + f.size, 0) > IMPORT_LIMITS.maxTotalBytes) {
        throw new Error("These files are too large together. Use fewer or smaller photos.")
      }
      const body = new FormData()
      body.set("restaurantId", restaurantId)
      for (const file of prepared) body.append("files", file)
      const res = await fetch("/api/menu-import", { method: "POST", body, signal: controller.signal })
      const data = (await res.json().catch(() => null)) as ScanResponse | null
      if (!data) {
        throw new Error(
          res.status === 504 || res.status === 413
            ? "That took too long or was too large. Try fewer photos at a time."
            : "We couldn't read the menu. Please try again.",
        )
      }
      if (!data.ok) throw new Error(data.message)
      setStep({ kind: "review", menu: data.menu, warnings: data.warnings })
    } catch (e) {
      if (controller.signal.aborted) return
      setError(e instanceof Error && e.message ? e.message : "We couldn't read the menu. Please try again.")
      setStep({ kind: "pick" })
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  function edit(next: DraftMenu) {
    if (step.kind !== "review") return
    setStep({ ...step, menu: next })
    if (problems.length) setProblems(validateDraft(next))
  }

  function add() {
    if (step.kind !== "review") return
    const found = validateDraft(step.menu)
    setProblems(found)
    if (found.length) return
    startAdding(async () => {
      const result = await applyMenuImportAction(toApplyInput(restaurantId, step.menu))
      if (!result.ok) {
        setProblems([result.error])
        return
      }
      toast.success(result.message ?? "Added to your menu.")
      onOpenChange(false)
    })
  }

  const included = step.kind === "review" ? countIncluded(step.menu) : 0
  const toCheck = step.kind === "review" ? countNeedingCheck(step.menu) : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {/* Phones: icon only (the label stays for screen readers); 44px tap area. */}
        <Button
          variant="outline"
          className="relative hit-target h-12 bg-white max-sm:size-10 max-sm:rounded-xl max-sm:px-0 lg:h-11"
          title="Scan a printed menu"
        >
          <ScanTextIcon aria-hidden /> <span className="max-sm:sr-only">Scan menu</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        dirty={step.kind === "review" && !adding}
        className={cn("sm:max-w-lg", step.kind === "review" && "sm:max-w-3xl")}
      >
        <DialogHeader>
          <DialogTitle>{step.kind === "review" ? "Check your menu" : "Scan a menu"}</DialogTitle>
          <DialogDescription>
            {step.kind === "review"
              ? `${included} ${included === 1 ? "item" : "items"} ticked${toCheck ? ` · ${toCheck} to check` : ""}. Nothing on your current menu changes.`
              : "Take photos of your printed menu, or upload them or a PDF. We read the dishes and prices, then you check them before anything is added."}
          </DialogDescription>
        </DialogHeader>

        {step.kind === "pick" ? (
          <div className="space-y-4">
            <input
              ref={pickRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ""
              }}
            />
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ""
              }}
            />
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-12 bg-white" onClick={() => cameraRef.current?.click()}>
                <CameraIcon aria-hidden /> Take photo
              </Button>
              <Button type="button" variant="outline" className="h-12 bg-white" onClick={() => pickRef.current?.click()}>
                <ImageIcon aria-hidden /> Choose files
              </Button>
            </div>
            {files.length ? (
              <ul aria-label="Files to scan" className="divide-y rounded-xl border bg-white">
                {files.map((file, i) => (
                  <li key={`${file.name}-${i}`} className="flex min-h-12 items-center gap-2 ps-3 pe-1">
                    {file.type === "application/pdf" ? (
                      <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    ) : (
                      <ImageIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1 truncate text-sm">{file.name || `Photo ${i + 1}`}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="relative hit-target size-9"
                      aria-label={`Remove ${file.name || `photo ${i + 1}`}`}
                      onClick={() => setFiles(files.filter((_, j) => j !== i))}
                    >
                      <XIcon aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="text-xs text-muted-foreground">
              Up to {IMPORT_LIMITS.maxFiles} photos or a PDF. Flat, well-lit, one page per photo works best. Photos are sent to
              our AI provider (Anthropic) only to read the menu; Mooko doesn&apos;t keep them.
            </p>
            {error ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            ) : null}
          </div>
        ) : null}

        {step.kind === "scanning" ? (
          <div role="status" className="grid place-items-center gap-3 py-10 text-center">
            <Loader2Icon className="size-8 animate-spin text-muted-foreground motion-reduce:animate-none" aria-hidden />
            <p className="font-medium">Reading your menu…</p>
            <p className="text-sm text-muted-foreground">This can take up to a minute.</p>
          </div>
        ) : null}

        {step.kind === "review" ? (
          <Review menu={step.menu} warnings={step.warnings} currency={currency} onChange={edit} />
        ) : null}

        {step.kind === "review" && problems.length ? (
          <ul role="alert" className="space-y-1 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {problems.slice(0, 5).map((p) => (
              <li key={p}>{p}</li>
            ))}
            {problems.length > 5 ? <li>And {problems.length - 5} more.</li> : null}
          </ul>
        ) : null}

        <DialogFooter>
          {step.kind === "pick" ? (
            <Button type="button" className="h-12 lg:h-11" disabled={!files.length} onClick={scan}>
              <ScanTextIcon aria-hidden /> Read menu
            </Button>
          ) : step.kind === "scanning" ? (
            <Button type="button" variant="outline" className="h-12 lg:h-11" onClick={reset}>
              Stop
            </Button>
          ) : (
            <>
              <Button type="button" variant="outline" className="h-12 lg:h-11" disabled={adding} onClick={reset}>
                Scan again
              </Button>
              <Button type="button" className="h-12 lg:h-11" disabled={adding || included === 0} onClick={add}>
                {adding ? <Loader2Icon className="animate-spin motion-reduce:animate-none" aria-hidden /> : null}
                Add {included} {included === 1 ? "item" : "items"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Review({
  menu,
  warnings,
  currency,
  onChange,
}: {
  menu: DraftMenu
  warnings: string[]
  currency: string
  onChange: (menu: DraftMenu) => void
}) {
  const otherCurrency = menu.currency && menu.currency !== currency ? menu.currency : null
  return (
    <div className="space-y-5">
      {warnings.length || menu.notes.length || otherCurrency ? (
        <div className="space-y-1 rounded-xl border bg-white p-3 text-sm">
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

      {menu.categories.map((cat) => {
        const ticked = cat.items.filter((i) => i.include).length
        return (
          <section key={cat.id} aria-label={cat.name || "Category"} className="space-y-2">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={ticked === cat.items.length ? true : ticked === 0 ? false : "indeterminate"}
                onCheckedChange={(v) => onChange(setCategoryIncluded(menu, cat.id, v === true))}
                aria-label={`Add all of ${cat.name || "this category"}`}
              />
              <Input
                value={cat.name}
                maxLength={TEXT_LIMITS.categoryName}
                aria-label="Category name"
                className="h-11 font-heading font-semibold"
                onChange={(e) => onChange(renameCategory(menu, cat.id, e.target.value))}
              />
            </div>
            <ul className="divide-y rounded-2xl border bg-white">
              {cat.items.map((item) => (
                <ItemRow key={item.id} item={item} currency={currency} menu={menu} onChange={onChange} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function ItemRow({
  item,
  currency,
  menu,
  onChange,
}: {
  item: DraftItem
  currency: string
  menu: DraftMenu
  onChange: (menu: DraftMenu) => void
}) {
  const id = useId()
  const set = (patch: Partial<DraftItem>) => onChange(updateItem(menu, item.id, patch))

  function removeSize(index: number) {
    const rest = item.variants.filter((_, i) => i !== index)
    // One size left is just a price.
    if (rest.length === 1) set({ variants: [], price: rest[0]!.price })
    else set({ variants: rest })
  }

  return (
    <li className={cn("space-y-2 p-3", !item.include && "bg-muted/40")}>
      <div className="flex items-center gap-3">
        <Checkbox
          checked={item.include}
          onCheckedChange={(v) => set({ include: v === true })}
          aria-label={`Add ${item.name || "this item"}`}
        />
        <Input
          value={item.name}
          maxLength={TEXT_LIMITS.itemName}
          aria-label="Item name"
          className={cn("h-11 min-w-0 flex-1", !item.include && "text-muted-foreground")}
          onChange={(e) => set({ name: e.target.value })}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative hit-target size-9 shrink-0"
          aria-label={`Remove ${item.name || "this item"} from the scan`}
          onClick={() => onChange(removeItem(menu, item.id))}
        >
          <Trash2Icon aria-hidden />
        </Button>
      </div>

      {item.include ? (
        <div className="space-y-2 ps-7">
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
                      set({ variants: item.variants.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })
                    }
                  />
                  <PriceInput
                    value={v.price}
                    currency={currency}
                    label={`Price of ${v.label || "this size"}`}
                    onChange={(price) => set({ variants: item.variants.map((x, j) => (j === i ? { ...x, price } : x)) })}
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
          ) : (
            <PriceInput value={item.price} currency={currency} label="Price" onChange={(price) => set({ price })} />
          )}

          <Textarea
            id={`${id}-desc`}
            value={item.description}
            maxLength={TEXT_LIMITS.description}
            rows={1}
            placeholder="Description (optional)"
            aria-label="Description"
            className="min-h-11 resize-y"
            onChange={(e) => set({ description: e.target.value })}
          />

          <div role="group" aria-label="Tags" className="flex flex-wrap gap-1.5">
            {MENU_TAGS.map((tag) => {
              const on = item.tags.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set({ tags: on ? item.tags.filter((t) => t !== tag) : MENU_TAGS.filter((t) => t === tag || item.tags.includes(t)) })}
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

          {item.flags.length ? (
            <p className="flex items-start gap-1.5 text-xs font-medium text-foreground">
              <AlertTriangleIcon className="mt-px size-3.5 shrink-0 text-warning" aria-hidden />
              <span>
                {item.flags.map((f) => FLAG_TEXT[f]).join(" · ")}
                {item.note ? <span className="font-normal text-muted-foreground"> ({item.note})</span> : null}
              </span>
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}

function PriceInput({
  value,
  currency,
  label,
  onChange,
}: {
  value: string
  currency: string
  label: string
  onChange: (value: string) => void
}) {
  return (
    <div className="relative w-28 shrink-0 sm:w-32">
      <span aria-hidden className="pointer-events-none absolute inset-y-0 start-3 grid place-items-center text-xs text-muted-foreground">
        {currency}
      </span>
      <Input
        value={value}
        inputMode="decimal"
        maxLength={14}
        aria-label={label}
        className="h-11 ps-12 tabular-nums"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
