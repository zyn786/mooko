"use client"

import { useState, useTransition } from "react"
import { CakeIcon, Loader2Icon, UserRoundCheckIcon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { savePerkAction } from "../actions"

const COPY = {
  perk_birthday: {
    icon: CakeIcon,
    title: "Birthday treat",
    body: "Guests who added their birthday get this reward on the first of their birthday month, usable until the month ends.",
    placeholder: "e.g. Free dessert",
  },
  perk_profile: {
    icon: UserRoundCheckIcon,
    title: "Welcome reward",
    body: "Once, when a guest with your card confirms their WhatsApp number.",
    placeholder: "e.g. Free drink",
  },
} as const

export function PerkForm({
  restaurantId,
  kind,
  rewardLabel: initialLabel,
  rewardValidDays: initialDays,
  status,
}: {
  restaurantId: string
  kind: keyof typeof COPY
  rewardLabel: string
  rewardValidDays: number
  status: "active" | "paused" | null
}) {
  const copy = COPY[kind]
  const Icon = copy.icon
  const [label, setLabel] = useState(initialLabel)
  const [days, setDays] = useState(initialDays)
  const [current, setCurrent] = useState(status)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const id = kind === "perk_birthday" ? "perk-bday" : "perk-profile"

  function save(next: "active" | "paused") {
    startTransition(async () => {
      const result = await savePerkAction({ restaurantId, kind, rewardLabel: label, rewardValidDays: days, status: next })
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      setErrors({})
      setCurrent(next)
      toast.success(next === "active" ? "Saved. It's on." : "Turned off.")
    })
  }

  return (
    <section className="space-y-4 rounded-2xl border bg-white p-5" aria-labelledby={`${id}-title`}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 id={`${id}-title`} className="font-semibold">
            {copy.title} <span className="text-sm font-normal text-muted-foreground">· {current === "active" ? "On" : "Off"}</span>
          </h3>
          <p className="text-sm text-muted-foreground">{copy.body}</p>
        </div>
      </div>
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          save("active")
        }}
      >
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
          <FormField id={`${id}-label`} label="Reward" error={errors.rewardLabel}>
            <Input
              id={`${id}-label`}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={60}
              placeholder={copy.placeholder}
              className="h-12"
              aria-invalid={errors.rewardLabel ? true : undefined}
              aria-describedby={describedBy(`${id}-label`, errors.rewardLabel)}
            />
          </FormField>
          {kind === "perk_profile" ? (
            <FormField id={`${id}-days`} label="Days to use it" error={errors.rewardValidDays}>
              <Input
                id={`${id}-days`}
                type="number"
                inputMode="numeric"
                min={1}
                max={365}
                value={days}
                onChange={(e) => setDays(Number(e.target.value) || 0)}
                className="h-12"
                aria-invalid={errors.rewardValidDays ? true : undefined}
                aria-describedby={describedBy(`${id}-days`, errors.rewardValidDays)}
              />
            </FormField>
          ) : null}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="submit" className="h-12" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {current === "active" ? "Save" : "Turn on"}
          </Button>
          {current === "active" ? (
            <Button type="button" variant="outline" className="h-12" disabled={pending} onClick={() => save("paused")}>
              Turn off
            </Button>
          ) : null}
        </div>
      </form>
    </section>
  )
}
