"use client"

import { useRef, useState, useTransition, type ReactNode } from "react"
import { EyeIcon, Loader2Icon, PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { describedBy, FormField } from "@/components/form-field"
import { useKeyboardInset, useSheetSwipe } from "@/lib/sheet-mobile"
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
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { saveCategory } from "../actions"
import type { MenuCategory } from "../queries"
import { OptionRow } from "./item-dialog"

const NAME_MAX = 60
const DESCRIPTION_MAX = 300
const SUGGESTIONS = ["Starters", "Mains", "BBQ", "Desserts", "Hot drinks", "Cold drinks", "Breakfast"]
const DESCRIPTION_HINT = "Shown under the category name on your menu."

/** "Hot Drinks", "hot drink" and "Hot-drinks" are the same category. */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "")
    .replace(/s$/, "")

const isPhone = () => window.matchMedia("(max-width: 639px)").matches

/** Characters used, shown only from 80% of the limit (the field stops at the limit). */
function Counter({ value, max }: { value: number; max: number }) {
  if (value < max * 0.8) return null
  return (
    <p aria-live="polite" className="text-right text-xs text-muted-foreground tabular-nums">
      {value}/{max}
    </p>
  )
}

export function CategoryDialog({
  restaurantId,
  category,
  categories = [],
  trigger,
  open: openProp,
  onOpenChange,
}: {
  restaurantId: string
  category?: MenuCategory
  /** The menu's categories: quick picks skip names already used, and duplicates are flagged. */
  categories?: { id: string; name: string }[]
  trigger?: ReactNode
  /** Controlled mode (e.g. opened from a menu item): the parent opens and closes the pop-up. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [openState, setOpenState] = useState(false)
  const open = openProp ?? openState
  function setOpen(next: boolean) {
    if (openProp === undefined) setOpenState(next)
    onOpenChange?.(next)
  }
  const [name, setName] = useState(category?.name ?? "")
  const [description, setDescription] = useState(category?.description ?? "")
  const [visible, setVisible] = useState(category?.isVisible ?? true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  /** Phones: the description field starts folded unless it already has text. */
  const [descriptionOpen, setDescriptionOpen] = useState(Boolean(category?.description))
  /** The name field was typed in (an empty name is only flagged after that). */
  const [touched, setTouched] = useState(false)
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const descriptionRef = useRef<HTMLTextAreaElement>(null)
  // Phones: swipe down to dismiss, and stay above the on-screen keyboard. Radix mounts the content
  // in a later commit, so the element lives in state (a ref wouldn't re-run the hooks).
  const [el, setEl] = useState<HTMLElement | null>(null)
  useSheetSwipe(el, { onOpenChange: setOpen, canDismiss: () => !pending })
  useKeyboardInset(el)
  const dirty =
    name !== (category?.name ?? "") ||
    description !== (category?.description ?? "") ||
    visible !== (category?.isVisible ?? true)

  const others = categories.filter((c) => c.id !== category?.id).map((c) => norm(c.name))
  const picks = SUGGESTIONS.filter((s) => !others.includes(norm(s)))
  const duplicate = name.trim() !== "" && others.includes(norm(name))
  const clientError = duplicate
    ? `You already have a category called “${name.trim()}”.`
    : touched && !name.trim()
      ? "Give the category a name."
      : undefined
  // The server's message wins (it's what actually failed); otherwise the live check.
  const nameError = errors.name ?? clientError

  function onSubmit() {
    if (!name.trim() || duplicate) {
      setTouched(true)
      return
    }
    // Lower the keyboard first, so the sheet closes smoothly.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    startTransition(async () => {
      const result = await saveCategory({
        restaurantId,
        requestId: request.current(),
        categoryId: category?.id,
        name,
        description,
        isVisible: visible,
      })
      if (result.ok) {
        request.next()
        toast.success(result.message ?? "Saved.")
        setErrors({})
        setTouched(false)
        setOpen(false)
        if (!category) {
          setName("")
          setDescription("")
          setVisible(true)
          setDescriptionOpen(false)
        }
      } else {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
      }
    })
  }

  function openDescription() {
    setDescriptionOpen(true)
    requestAnimationFrame(() => descriptionRef.current?.focus())
  }

  return (
    // While saving, nothing closes the pop-up (Escape, outside taps, Cancel and swipes are all blocked).
    <Dialog open={open} onOpenChange={(next) => (pending && !next ? undefined : setOpen(next))}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      {/* Sections pad themselves; the footer carries the bottom safe area on phones.
          Phones: Cancel lives in the header grid (first in tab order, so focus doesn't open the
          keyboard); the name field isn't focused automatically. */}
      <DialogContent
        ref={setEl}
        dirty={dirty}
        phoneCancel={false}
        // Phones: focus the sheet itself, so the keyboard doesn't open while it slides in.
        onOpenAutoFocus={(e) => {
          if (!isPhone()) return
          e.preventDefault()
          ;(e.currentTarget as HTMLElement).focus({ preventScroll: true })
        }}
        onEscapeKeyDown={(e) => {
          if (pending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (pending) e.preventDefault()
        }}
        // minmax(0,1fr): the one-row quick picks scroll instead of widening the sheet.
        // Phones: --kb / --vvh (useKeyboardInset) keep it above the keyboard.
        className="grid-cols-[minmax(0,1fr)] gap-0 p-0 max-sm:bottom-[var(--kb,0px)] max-sm:max-h-[calc(var(--vvh,100dvh)-0.75rem-env(safe-area-inset-top))] max-sm:transition-[bottom,max-height] sm:max-h-[92dvh] sm:max-w-lg sm:p-0"
      >
        <DialogHeader
          data-sheet-drag-zone
          className="border-b px-5 pt-6 pb-4 max-sm:grid max-sm:grid-cols-[88px_minmax(0,1fr)_88px] max-sm:items-center max-sm:gap-0 max-sm:px-2 max-sm:pt-5 max-sm:pb-2 sm:px-6 sm:pt-5 sm:pr-14"
        >
          <DialogCancel
            variant="ghost"
            disabled={pending}
            className="h-11 justify-self-start rounded-xl px-3 text-base font-medium sm:hidden"
          >
            Cancel
          </DialogCancel>
          <DialogTitle className="max-sm:truncate max-sm:px-0 sm:font-heading sm:text-xl">
            {category ? "Edit category" : "Add category"}
          </DialogTitle>
          <DialogDescription className="max-sm:sr-only">
            Categories group your menu, like sections in a printed menu.
          </DialogDescription>
        </DialogHeader>
        <form action={onSubmit} noValidate>
          <div className="flex flex-col gap-6 px-5 py-5 sm:px-6">
            {/* Name and its quick picks are one group: the chips fill in the field right above them. */}
            <div className="space-y-3">
              <FormField id="category-name" label="Name" error={errors.name}>
                <Input
                  id="category-name"
                  name="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    setTouched(true)
                  }}
                  placeholder="e.g. Hot drinks"
                  maxLength={NAME_MAX}
                  required
                  autoCapitalize="words"
                  autoComplete="off"
                  enterKeyHint="done"
                  className="h-12 max-sm:rounded-xl max-sm:text-base sm:h-11"
                  aria-invalid={nameError ? true : undefined}
                  aria-describedby={
                    errors.name
                      ? describedBy("category-name", errors.name)
                      : clientError
                        ? "category-name-check"
                        : undefined
                  }
                />
                {!errors.name && clientError ? (
                  <p id="category-name-check" role="alert" className="text-xs font-medium text-destructive">
                    {clientError}
                  </p>
                ) : null}
                <Counter value={name.length} max={NAME_MAX} />
              </FormField>

              {category || picks.length === 0 ? null : (
                <div role="group" aria-label="Quick pick">
                  {/* Phones: one scrolling row (py-1 keeps the 44px tap areas inside the scroller). */}
                  <div className="-mx-5 flex gap-1.5 no-scrollbar overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0">
                    {picks.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setName(s)
                          setTouched(true)
                        }}
                        aria-pressed={name === s}
                        className={cn(
                          "pressable relative hit-target inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8 sm:px-3 sm:text-xs",
                          name === s ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Phones: folded behind a text button until needed (or already filled in). */}
            {descriptionOpen ? null : (
              <button
                type="button"
                onClick={openDescription}
                className="-my-2.5 inline-flex h-11 items-center gap-1.5 self-start rounded-xl text-sm font-semibold text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:hidden"
              >
                <PlusIcon className="size-4" aria-hidden /> Add a description (optional)
              </button>
            )}
            <FormField
              id="category-description"
              label="Description (optional)"
              hint={DESCRIPTION_HINT}
              error={errors.description}
              className={descriptionOpen ? undefined : "max-sm:hidden"}
            >
              <Textarea
                ref={descriptionRef}
                id="category-description"
                name="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Served 8 am – 12 pm"
                maxLength={DESCRIPTION_MAX}
                className="max-sm:min-h-20 max-sm:rounded-xl max-sm:text-base"
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={describedBy("category-description", errors.description, DESCRIPTION_HINT)}
              />
              <Counter value={description.length} max={DESCRIPTION_MAX} />
            </FormField>

            <OptionRow
              icon={<EyeIcon className="size-4" />}
              title="Show on menu"
              body="Off hides it and its items from guests."
              checked={visible}
              onChange={setVisible}
              compact
            />
          </div>

          <DialogFooter className="sticky bottom-0 border-t bg-background px-5 py-4 sm:px-6 max-sm:mx-0 max-sm:mb-0 max-sm:px-5 max-sm:pt-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] [[data-keyboard=open]_&]:max-sm:pb-3">
            {/* Phones: Cancel is in the header, so the bar holds only the primary. */}
            <DialogCancel variant="outline" disabled={pending} className="h-11 bg-white max-sm:hidden">
              Cancel
            </DialogCancel>
            <Button
              type="submit"
              className="h-12 w-full disabled:opacity-40 max-sm:rounded-xl max-sm:border-[1.5px] max-sm:border-brand-black max-sm:bg-brand-lime max-sm:font-bold max-sm:text-brand-black max-sm:hover:bg-brand-lime/80 sm:h-11 sm:w-auto"
              disabled={pending || !name.trim() || duplicate}
              aria-busy={pending || undefined}
            >
              {pending ? (
                <>
                  <Loader2Icon className="animate-spin" aria-hidden /> {category ? "Saving…" : "Adding…"}
                </>
              ) : category ? (
                "Save category"
              ) : (
                "Add category"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
