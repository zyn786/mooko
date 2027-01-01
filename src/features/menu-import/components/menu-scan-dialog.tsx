"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { CameraIcon, ImageIcon, ImagePlusIcon, Loader2Icon, ScanTextIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { applyMenuImportAction } from "../actions"
import {
  countIncluded,
  countNeedingCheck,
  idsToCheck,
  markExisting,
  mergeDrafts,
  toApplyInput,
  validateDraft,
  type ExistingCategory,
} from "../draft-ops"
import { prepareFiles } from "../image-prep"
import { IMPORT_LIMITS, type DraftMenu, type FailedFile, type ScanResponse } from "../schema"
import { PhotoThumb, type ScanFile } from "./menu-photo"
import { ScanReview } from "./scan-review"

type Draft = { menu: DraftMenu; warnings: string[]; failed: { photo: ScanFile; reason: FailedFile["reason"] }[] }

/**
 * "Scan menu": owners and managers photograph or upload their printed menu, the AI reads it, they
 * check and edit the draft here, then add the ticked items. Add only: nothing on the current menu
 * changes. Photos go to the AI provider only to read them; Mooko doesn't store them.
 */
export function MenuScanDialog({
  restaurantId,
  currency,
  existing,
  primary = false,
}: {
  restaurantId: string
  currency: string
  /** Names on the live menu, to leave out dishes it already has. */
  existing: ExistingCategory[]
  /** The main button of an empty menu, instead of the small one in the page header. */
  primary?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<"pick" | "scanning" | "review">("pick")
  /** Files waiting to be read, and files already read (items point into this list). */
  const [files, setFiles] = useState<ScanFile[]>([])
  const [read, setRead] = useState<ScanFile[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [checking, setChecking] = useState<ReadonlySet<string> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [adding, startAdding] = useTransition()
  const abortRef = useRef<AbortController | null>(null)
  const pickRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  /** Every local photo address made, freed when the dialog closes. */
  const urls = useRef<string[]>([])

  useEffect(
    () => () => {
      abortRef.current?.abort()
      for (const url of urls.current) URL.revokeObjectURL(url)
    },
    [],
  )

  function go(next: typeof step) {
    setStep(next)
    // The button that was pressed is gone: keep the focus in the dialog, at its new start.
    requestAnimationFrame(() => titleRef.current?.focus())
  }

  function onOpenChange(next: boolean) {
    setOpen(next)
    if (next) return
    abortRef.current?.abort()
    abortRef.current = null
    for (const url of urls.current) URL.revokeObjectURL(url)
    urls.current = []
    setStep("pick")
    setFiles([])
    setRead([])
    setDraft(null)
    setChecking(null)
    setError(null)
    setProblems([])
  }

  function addFiles(list: FileList | null) {
    if (!list?.length) return
    const usable = Array.from(list).filter((f) => f.type.startsWith("image/") || f.type === "application/pdf")
    const room = IMPORT_LIMITS.maxFiles - files.length
    setError(
      usable.length < list.length
        ? "Only photos and PDFs can be scanned."
        : usable.length > room
          ? `Add up to ${IMPORT_LIMITS.maxFiles} files at a time. You can add more pages after this scan.`
          : null,
    )
    const added = usable.slice(0, room).map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))
    urls.current.push(...added.map((f) => f.url))
    setFiles([...files, ...added])
  }

  async function scan() {
    setError(null)
    go("scanning")
    const controller = new AbortController()
    abortRef.current = controller
    const failedText = "We couldn't read the menu. Please try again."
    try {
      const body = new FormData()
      body.set("restaurantId", restaurantId)
      for (const file of await prepareFiles(files.map((f) => f.file))) body.append("files", file)
      const res = await fetch("/api/menu-import", { method: "POST", body, signal: controller.signal })
      const data = (await res.json().catch(() => null)) as ScanResponse | null
      if (!data) {
        throw new Error(
          res.status === 504 || res.status === 413
            ? "That took too long or was too large. Try fewer photos at a time."
            : failedText,
        )
      }
      if (!data.ok) throw new Error(data.message)
      // Stopped or closed while the answer was being unpacked.
      if (controller.signal.aborted) return

      const offset = read.length
      const scanned = markExisting(data.menu, existing)
      const placed: DraftMenu = {
        ...scanned,
        categories: scanned.categories.map((c) => ({
          ...c,
          items: c.items.map((i) => ({ ...i, page: i.page === undefined ? undefined : i.page + offset })),
        })),
      }
      setDraft({
        menu: draft ? mergeDrafts(draft.menu, placed) : placed,
        warnings: [...new Set([...(draft?.warnings ?? []), ...data.warnings])],
        failed: data.failed.flatMap((f) => (files[f.file] ? [{ photo: files[f.file]!, reason: f.reason }] : [])),
      })
      setRead([...read, ...files])
      setFiles([])
      setChecking(null)
      setProblems([])
      go("review")
    } catch (e) {
      if (controller.signal.aborted) return
      // The browser's own network message means nothing to an owner.
      setError(e instanceof TypeError ? "No connection. Check your internet and try again." : e instanceof Error && e.message ? e.message : failedText)
      go("pick")
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  function stop() {
    abortRef.current?.abort()
    abortRef.current = null
    go("pick")
  }

  function edit(menu: DraftMenu) {
    if (!draft) return
    setDraft({ ...draft, menu })
    if (problems.length) setProblems(validateDraft(menu))
  }

  function add() {
    if (!draft) return
    const found = validateDraft(draft.menu)
    setProblems(found)
    if (found.length) {
      setChecking(new Set(idsToCheck(draft.menu)))
      return
    }
    startAdding(async () => {
      const result = await applyMenuImportAction(toApplyInput(restaurantId, draft.menu))
      if (!result.ok) {
        setProblems([result.error])
        return
      }
      toast.success(result.message ?? "Added to your menu.")
      onOpenChange(false)
    })
  }

  const included = draft ? countIncluded(draft.menu) : 0
  const toCheck = draft ? countNeedingCheck(draft.menu) : 0
  const more = draft !== null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {primary ? (
          <Button className="h-12 lg:h-11">
            <ScanTextIcon aria-hidden /> Scan menu
          </Button>
        ) : (
          // Phones: icon only (the label stays for screen readers); 44px tap area.
          <Button
            variant="outline"
            className="relative hit-target h-12 bg-white max-sm:size-10 max-sm:rounded-xl max-sm:px-0 lg:h-11"
            title="Scan a printed menu"
          >
            <ScanTextIcon aria-hidden /> <span className="max-sm:sr-only">Scan menu</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        dirty={(more || step === "scanning") && !adding}
        className={cn("grid-cols-[minmax(0,1fr)] sm:max-w-lg", step === "review" && "sm:max-w-3xl lg:max-w-5xl")}
      >
        <DialogHeader>
          <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
            {step === "review" ? "Check your menu" : more ? "Add more pages" : "Scan a menu"}
          </DialogTitle>
          <DialogDescription>
            {step === "review"
              ? `${included} ${included === 1 ? "item" : "items"} ticked${toCheck ? `, ${toCheck} to check` : ""}. Nothing already on your menu changes.`
              : more
                ? "New dishes join the ones you're checking. Your edits stay."
                : "Take a photo of each page, or upload photos or a PDF. You check every dish and price before anything is added."}
          </DialogDescription>
        </DialogHeader>

        {step === "pick" ? (
          <div
            className={cn("space-y-4 rounded-2xl", dragging && "outline-2 outline-offset-8 outline-brand-black outline-dashed")}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false)
            }}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              addFiles(e.dataTransfer.files)
            }}
          >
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
            {files.length ? (
              <ul aria-label="Pages to scan" className="grid grid-cols-3 gap-2">
                {files.map((photo, i) => (
                  <li key={photo.id} className="relative">
                    <PhotoThumb photo={photo} className="aspect-[3/4] w-full rounded-xl border" />
                    <span className="absolute bottom-1.5 left-1.5 rounded-full bg-brand-black px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
                      {i + 1}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove page ${i + 1}`}
                      onClick={() => setFiles(files.filter((f) => f.id !== photo.id))}
                      className="pressable absolute top-0 right-0 grid size-11 place-items-center rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="grid size-7 place-items-center rounded-full border bg-white">
                        <XIcon className="size-4" aria-hidden />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-12 bg-white"
                disabled={files.length >= IMPORT_LIMITS.maxFiles}
                onClick={() => cameraRef.current?.click()}
              >
                <CameraIcon aria-hidden /> {files.length ? "Next page" : "Take photo"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-12 bg-white"
                disabled={files.length >= IMPORT_LIMITS.maxFiles}
                onClick={() => pickRef.current?.click()}
              >
                <ImageIcon aria-hidden /> Choose files
              </Button>
            </div>
            {error ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              Up to {IMPORT_LIMITS.maxFiles} at a time. Flat, well lit, one page per photo reads best. An AI reads them: they
              go to DeepSeek in China, and Mooko doesn&apos;t keep them.
            </p>
          </div>
        ) : null}

        {step === "scanning" ? (
          <div className="space-y-5 py-4 text-center">
            <ul aria-hidden className="flex justify-center gap-2">
              {files.map((photo) => (
                <li key={photo.id} className="w-12 sm:w-16">
                  <PhotoThumb photo={photo} className="aspect-[3/4] w-full rounded-lg border" />
                </li>
              ))}
            </ul>
            <div role="status" className="space-y-1">
              <p className="flex items-center justify-center gap-2 font-medium">
                <Loader2Icon className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none" aria-hidden />
                Reading {files.length === 1 ? "your menu" : `${files.length} pages`}…
              </p>
              <p className="text-sm text-muted-foreground">This can take up to a minute. Keep this open.</p>
            </div>
          </div>
        ) : null}

        {step === "review" && draft ? (
          <ScanReview
            menu={draft.menu}
            warnings={draft.warnings}
            currency={currency}
            photos={read}
            failed={draft.failed}
            onRetry={() => {
              setFiles(draft.failed.map((f) => f.photo))
              go("pick")
            }}
            checking={checking}
            onChecking={setChecking}
            onChange={edit}
          />
        ) : null}

        <DialogFooter
          className={cn(
            // Pulled over the dialog's own bottom padding, so the list doesn't show below the bar.
            step === "review" &&
              "z-10 max-sm:-bottom-[max(1.5rem,env(safe-area-inset-bottom))] max-sm:flex-row max-sm:flex-wrap max-sm:[&>[data-slot=button]]:w-auto max-sm:[&>[data-slot=button]]:flex-1 sm:sticky sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:flex-wrap sm:border-t sm:bg-background sm:px-6 sm:py-4",
          )}
        >
          {step === "review" && problems.length ? (
            <ul role="alert" className="w-full space-y-1 text-sm text-destructive">
              {problems.slice(0, 2).map((p) => (
                <li key={p}>{p}</li>
              ))}
              {problems.length > 2 ? <li>And {problems.length - 2} more.</li> : null}
            </ul>
          ) : null}
          {step === "pick" ? (
            <>
              {more ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 bg-white lg:h-11"
                  onClick={() => {
                    setFiles([])
                    setError(null)
                    go("review")
                  }}
                >
                  Back to checking
                </Button>
              ) : null}
              <Button type="button" className="h-12 lg:h-11" disabled={!files.length} onClick={scan}>
                <ScanTextIcon aria-hidden /> {files.length > 1 ? `Read ${files.length} pages` : "Read menu"}
              </Button>
            </>
          ) : step === "scanning" ? (
            <Button type="button" variant="outline" className="h-12 bg-white lg:h-11" onClick={stop}>
              Stop
            </Button>
          ) : (
            <>
              <Button type="button" variant="outline" className="h-12 bg-white lg:h-11" disabled={adding} onClick={() => go("pick")}>
                <ImagePlusIcon className="max-sm:hidden" aria-hidden /> Add pages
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
