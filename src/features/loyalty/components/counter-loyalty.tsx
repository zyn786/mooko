"use client"

import { useState, useTransition } from "react"
import { CircleAlertIcon, GiftIcon, Loader2Icon, StampIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { CounterCard } from "@/lib/engines/loyalty"
import { counterOpenAction, counterRedeemAction, counterStampAction } from "../actions"
import { CardScanner } from "./card-scanner"
import { StampDots } from "./stamp-dots"

const BLOCKS: Record<string, string> = {
  paused: "The loyalty card is paused, so no stamps can be added.",
  branch: "This card doesn't collect stamps at this branch.",
  cooldown: "This card got a stamp a short while ago. Try again later.",
  daily_cap: "This card has had today's stamps already.",
  code_used: "Stamp added for this code. For another visit, ask the guest to show their card again.",
  closed: "This card is no longer active.",
}

type Branch = { id: string; name: string }

/**
 * The counter's loyalty panel: read a card, add the visit's stamp, hand over rewards.
 * On /staff the device's branch applies (`branches` omitted); on the dashboard an owner or
 * manager picks the branch first.
 */
export function CounterLoyalty({ branches }: { branches?: Branch[] }) {
  const [branchId, setBranchId] = useState<string | null>(branches?.length === 1 ? branches[0].id : null)
  const [code, setCode] = useState<string | null>(null)
  const [card, setCard] = useState<CounterCard | null>(null)
  // One key per opened card: a retried tap can never add a second stamp.
  const [stampKey, setStampKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const needsBranch = branches !== undefined
  const branch = needsBranch ? branchId : null

  function open(nextCode: string) {
    if (needsBranch && !branchId) {
      setError("Choose the branch first.")
      return
    }
    startTransition(async () => {
      const result = await counterOpenAction({ code: nextCode, branchId: branch })
      if (!result.ok || !result.data) {
        setCard(null)
        setCode(null)
        setError(result.ok ? "Please try again." : result.error)
        return
      }
      setError(null)
      setCode(nextCode)
      setCard(result.data)
      setStampKey(crypto.randomUUID())
      setConfirming(null)
    })
  }

  function stamp() {
    if (!code || !stampKey) return
    startTransition(async () => {
      const result = await counterStampAction({ code, branchId: branch, key: stampKey })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? "Stamp added.")
      const refreshed = await counterOpenAction({ code, branchId: branch })
      if (refreshed.ok && refreshed.data) setCard(refreshed.data)
    })
  }

  function redeem(rewardId: string) {
    if (!code) return
    startTransition(async () => {
      const result = await counterRedeemAction({ code, branchId: branch, rewardId })
      setConfirming(null)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? "Redeemed.")
      const refreshed = await counterOpenAction({ code, branchId: branch })
      if (refreshed.ok && refreshed.data) setCard(refreshed.data)
    })
  }

  function close() {
    setCard(null)
    setCode(null)
    setStampKey(null)
    setConfirming(null)
    setError(null)
  }

  return (
    <div className="space-y-4">
      {needsBranch ? (
        <div className="space-y-2">
          <Label htmlFor="counter-branch">Branch</Label>
          <Select
            value={branchId ?? undefined}
            onValueChange={(v) => {
              setBranchId(v)
              close()
            }}
          >
            <SelectTrigger id="counter-branch" className="h-12 w-full">
              <SelectValue placeholder="Choose the branch you're at" />
            </SelectTrigger>
            <SelectContent>
              {branches!.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {card ? (
        <section className="space-y-4 rounded-2xl border bg-white p-5" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Guest card</p>
              <p className="font-heading text-xl font-bold tracking-tight">
                {card.stamps} of {card.stampsRequired} stamps
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 shrink-0"
              disabled={pending}
              onClick={close}
              aria-label="Close card"
            >
              <XIcon aria-hidden />
            </Button>
          </div>
          <StampDots stamps={card.stamps} total={card.stampsRequired} />
          <p className="text-sm">
            Reward: <span className="font-medium">{card.rewardLabel}</span>
            {card.template === "buy_x" && card.itemLabel ? (
              <span className="text-muted-foreground"> · one stamp per {card.itemLabel.replace(/s$/, "")} bought</span>
            ) : (
              <span className="text-muted-foreground"> · one stamp per visit</span>
            )}
          </p>

          {card.canStamp ? (
            <Button type="button" className="h-12 w-full" disabled={pending} onClick={stamp}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <StampIcon aria-hidden />}
              Add stamp
            </Button>
          ) : card.stampBlock ? (
            <p className="flex gap-2 rounded-xl bg-muted p-3 text-sm">
              <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              {BLOCKS[card.stampBlock]}
            </p>
          ) : null}

          {card.rewards.length ? (
            <div className="space-y-2">
              <h3 className="font-semibold">Rewards ready</h3>
              {!card.verified ? (
                <p className="text-sm text-muted-foreground">
                  The guest must confirm their WhatsApp number in Mooko before using a reward.
                </p>
              ) : null}
              <ul className="space-y-2">
                {card.rewards.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <GiftIcon className="size-5 shrink-0" aria-hidden />
                      <span className="min-w-0 break-words font-medium">{r.label}</span>
                    </span>
                    {confirming === r.id ? (
                      <span className="flex gap-2">
                        <Button type="button" variant="outline" className="h-11" onClick={() => setConfirming(null)}>
                          Cancel
                        </Button>
                        <Button type="button" className="h-11" disabled={pending} onClick={() => redeem(r.id)}>
                          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                          Confirm
                        </Button>
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        disabled={!card.verified || pending}
                        onClick={() => setConfirming(r.id)}
                      >
                        Redeem
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : (
        <>
          {error ? (
            <p role="alert" className="flex gap-2 rounded-xl border border-destructive/40 bg-white p-3 text-sm text-destructive">
              <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              {error}
            </p>
          ) : null}
          <CardScanner onCode={open} busy={pending} />
        </>
      )}
    </div>
  )
}
