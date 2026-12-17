"use client"

import { useState, useTransition } from "react"
import { ChevronDownIcon, Loader2Icon, MinusIcon, PlusIcon, SlidersHorizontalIcon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "cn"
import { saveStampCardAction } from "../actions"
import { StampDots } from "./stamp-dots"

type Template = "visit" | "buy_x"
export type StampCardValues = {
  template: Template
  stampsRequired: number
  rewardLabel: string
  itemLabel: string
  cooldownHours: number
  dailyCap: number
  stampExpiryDays: number | null
  rewardValidDays: number
  branchIds: string[]
  status: "active" | "paused"
}

const TEMPLATES: { id: Template; title: string; body: string }[] = [
  { id: "visit", title: "Stamp per visit", body: "One stamp each time a guest visits. Staff confirm it at the counter." },
  { id: "buy_x", title: "Buy X, get 1 free", body: "One stamp per item bought, e.g. 6 coffees then one free." },
]

const COOLDOWNS = [0, 1, 2, 4, 8, 12, 24]
const EXPIRY = [null, 90, 180, 365]

export function StampCardForm({
  restaurantId,
  initial,
  branches,
  exists,
}: {
  restaurantId: string
  initial: StampCardValues
  branches: { id: string; name: string }[]
  exists: boolean
}) {
  const [v, setV] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const set = <K extends keyof StampCardValues>(key: K, value: StampCardValues[K]) => setV((s) => ({ ...s, [key]: value }))
  const allBranches = v.branchIds.length === 0

  function save(status: StampCardValues["status"]) {
    startTransition(async () => {
      const result = await saveStampCardAction({ restaurantId, ...v, status })
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      setErrors({})
      set("status", status)
      toast.success(result.message ?? "Saved.")
    })
  }

  const unit = v.template === "buy_x" && v.itemLabel.trim() ? v.itemLabel.trim() : "visits"
  const headline =
    v.template === "buy_x" && v.itemLabel.trim()
      ? `Buy ${v.stampsRequired} ${v.itemLabel.trim()}, get ${v.rewardLabel.trim() || "your reward"}`
      : `After ${v.stampsRequired} visits: ${v.rewardLabel.trim() || "your reward"}`

  return (
    <form
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        save(v.status)
      }}
    >
      <div className="min-w-0 space-y-6">
        <fieldset className="space-y-3">
          <legend className="mb-3 font-medium">Card type</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {TEMPLATES.map((t) => (
              <label
                key={t.id}
                className={cn(
                  "pressable flex cursor-pointer gap-3 rounded-2xl border bg-white p-4",
                  v.template === t.id && "border-brand-black ring-1 ring-brand-black",
                )}
              >
                <input
                  type="radio"
                  name="template"
                  value={t.id}
                  checked={v.template === t.id}
                  onChange={() => set("template", t.id)}
                  className="mt-1 size-4 accent-[#111111]"
                />
                <span className="min-w-0">
                  <span className="block font-semibold">{t.title}</span>
                  <span className="block text-sm text-muted-foreground">{t.body}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {v.template === "buy_x" ? (
          <FormField id="lp-item" label="What guests buy" hint="Plural, e.g. coffees, burgers, shakes" error={errors.itemLabel}>
            <Input
              id="lp-item"
              value={v.itemLabel}
              onChange={(e) => set("itemLabel", e.target.value)}
              maxLength={40}
              className="h-12"
              aria-invalid={errors.itemLabel ? true : undefined}
              aria-describedby={describedBy("lp-item", errors.itemLabel, true)}
            />
          </FormField>
        ) : null}

        <div className="space-y-2">
          <Label id="lp-stamps-label">Stamps to fill the card</Label>
          <div className="flex items-center gap-3" role="group" aria-labelledby="lp-stamps-label">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-12"
              aria-label="One stamp fewer"
              disabled={v.stampsRequired <= 2}
              onClick={() => set("stampsRequired", Math.max(2, v.stampsRequired - 1))}
            >
              <MinusIcon aria-hidden />
            </Button>
            <output className="min-w-10 text-center font-heading text-2xl font-bold" aria-live="polite">
              {v.stampsRequired}
            </output>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-12"
              aria-label="One stamp more"
              disabled={v.stampsRequired >= 30}
              onClick={() => set("stampsRequired", Math.min(30, v.stampsRequired + 1))}
            >
              <PlusIcon aria-hidden />
            </Button>
          </div>
          {errors.stampsRequired ? <p className="text-sm text-destructive">{errors.stampsRequired}</p> : null}
        </div>

        <FormField id="lp-reward" label="Reward" hint="What a full card gets, e.g. Free coffee" error={errors.rewardLabel}>
          <Input
            id="lp-reward"
            value={v.rewardLabel}
            onChange={(e) => set("rewardLabel", e.target.value)}
            maxLength={60}
            className="h-12"
            aria-invalid={errors.rewardLabel ? true : undefined}
            aria-describedby={describedBy("lp-reward", errors.rewardLabel, true)}
          />
        </FormField>

        <details className="group rounded-2xl border bg-white">
          <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 hover:bg-muted/40 [&::-webkit-details-marker]:hidden">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted" aria-hidden>
              <SlidersHorizontalIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Rules</span>
              <span className="block text-sm text-muted-foreground">
                {v.cooldownHours === 0 ? "No wait between stamps" : `${v.cooldownHours} h between stamps`} · up to {v.dailyCap} a
                day · rewards last {v.rewardValidDays} {v.rewardValidDays === 1 ? "day" : "days"}
              </span>
            </span>
            <ChevronDownIcon
              className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <div className="space-y-4 border-t p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="lp-cooldown" label="Time between stamps" hint="Stops a second stamp for the same visit">
                <Select value={String(v.cooldownHours)} onValueChange={(x) => set("cooldownHours", Number(x))}>
                  <SelectTrigger id="lp-cooldown" className="h-12 w-full" aria-describedby="lp-cooldown-hint">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COOLDOWNS.map((h) => (
                      <SelectItem key={h} value={String(h)}>
                        {h === 0 ? "No wait" : h === 1 ? "1 hour" : `${h} hours`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField id="lp-cap" label="Stamps per day" hint="Most stamps one card can get in a day">
                <Select value={String(v.dailyCap)} onValueChange={(x) => set("dailyCap", Number(x))}>
                  <SelectTrigger id="lp-cap" className="h-12 w-full" aria-describedby="lp-cap-hint">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField id="lp-expiry" label="Stamps expire" hint="Counted from the card's last stamp">
                <Select
                  value={v.stampExpiryDays === null ? "never" : String(v.stampExpiryDays)}
                  onValueChange={(x) => set("stampExpiryDays", x === "never" ? null : Number(x))}
                >
                  <SelectTrigger id="lp-expiry" className="h-12 w-full" aria-describedby="lp-expiry-hint">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPIRY.map((d) => (
                      <SelectItem key={d ?? "never"} value={d === null ? "never" : String(d)}>
                        {d === null ? "Never" : `After ${d} days without a stamp`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField id="lp-valid" label="Days to use a reward" error={errors.rewardValidDays}>
                <Input
                  id="lp-valid"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={365}
                  value={v.rewardValidDays}
                  onChange={(e) => set("rewardValidDays", Number(e.target.value) || 0)}
                  className="h-12"
                  aria-invalid={errors.rewardValidDays ? true : undefined}
                  aria-describedby={describedBy("lp-valid", errors.rewardValidDays)}
                />
              </FormField>
            </div>
            {branches.length > 1 ? (
              <fieldset className="space-y-2">
                <legend className="mb-2 font-medium">Branches</legend>
                <label className="flex min-h-11 items-center gap-3">
                  <Checkbox checked={allBranches} onCheckedChange={(c) => set("branchIds", c ? [] : [branches[0].id])} />
                  All branches
                </label>
                {!allBranches
                  ? branches.map((b) => (
                      <label key={b.id} className="flex min-h-11 items-center gap-3 pl-6">
                        <Checkbox
                          checked={v.branchIds.includes(b.id)}
                          onCheckedChange={(c) =>
                            set(
                              "branchIds",
                              c
                                ? [...v.branchIds, b.id]
                                : v.branchIds.filter((id) => id !== b.id).length
                                  ? v.branchIds.filter((id) => id !== b.id)
                                  : [],
                            )
                          }
                        />
                        <span className="min-w-0 break-words">{b.name}</span>
                      </label>
                    ))
                  : null}
              </fieldset>
            ) : null}
          </div>
        </details>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="submit" className="h-12" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {exists ? "Save card" : "Start the loyalty card"}
          </Button>
          {exists ? (
            <Button
              type="button"
              variant="outline"
              className="h-12"
              disabled={pending}
              onClick={() => save(v.status === "active" ? "paused" : "active")}
            >
              {v.status === "active" ? "Pause card" : "Resume card"}
            </Button>
          ) : null}
        </div>
        {exists && v.status === "paused" ? (
          <p role="status" className="text-sm text-muted-foreground">
            Paused: guests keep their stamps and rewards, but can&apos;t join or collect stamps until you resume it.
          </p>
        ) : null}
      </div>

      <aside aria-label="Preview" className="min-w-0">
        <div className="space-y-4 rounded-3xl bg-brand-black p-5 text-white lg:sticky lg:top-22">
          <p className="text-xs font-semibold tracking-wide text-white/70 uppercase">What guests see</p>
          <p className="font-heading text-xl font-bold tracking-tight break-words">{headline}</p>
          <div className="rounded-2xl bg-white p-4 text-brand-black">
            <StampDots stamps={Math.min(2, v.stampsRequired - 1)} total={v.stampsRequired} />
          </div>
          <p className="text-sm text-white/70">
            One stamp per {v.template === "buy_x" ? (unit === "visits" ? "item" : unit.replace(/s$/, "")) : "visit"}, added by
            staff at the counter.
          </p>
        </div>
      </aside>
    </form>
  )
}
