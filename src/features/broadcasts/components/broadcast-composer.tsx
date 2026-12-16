"use client"

import { useState, useTransition } from "react"
import { BellIcon, Loader2Icon, MailIcon, SendIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SEGMENTED_TRACK, segmentClass } from "@/components/ui/segmented"
import { Textarea } from "@/components/ui/textarea"
import {
  BODY_MAX,
  SEGMENT_TEXT,
  TITLE_MAX,
  type BroadcastChannel,
  type BroadcastSegment,
  type SegmentCount,
} from "@/lib/engines/notification/broadcast-core"
import { createBroadcastAction } from "../actions"

const guests = (n: number) => `${n} guest${n === 1 ? "" : "s"}`

/** Reach of a segment for the chosen channels (a guest on both counts once). */
function reach(count: SegmentCount | undefined, channels: BroadcastChannel[]): number {
  if (!count) return 0
  if (channels.length === 2) return count.guests
  return channels[0] === "push" ? count.push : channels[0] === "email" ? count.email : 0
}

export function BroadcastComposer({
  restaurantId,
  restaurantName,
  segments,
  counts,
  channels: configured,
  minLocal,
  maxLocal,
}: {
  restaurantId: string
  restaurantName: string
  segments: BroadcastSegment[]
  counts: Record<string, SegmentCount>
  /** Channels the platform can send on (push keys / email provider set up). */
  channels: Record<BroadcastChannel, boolean>
  minLocal: string
  maxLocal: string
}) {
  const [segment, setSegment] = useState<BroadcastSegment>(segments[0] ?? "all")
  const [channels, setChannels] = useState<BroadcastChannel[]>(
    (["push", "email"] as const).filter((c) => configured[c]),
  )
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [when, setWhen] = useState<"now" | "later">("now")
  const [sendAt, setSendAt] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()

  const count = counts[segment]
  const total = reach(count, channels)
  const nothingConfigured = !configured.push && !configured.email

  const toggle = (c: BroadcastChannel, on: boolean) =>
    setChannels((prev) => (on ? [...new Set([...prev, c])] : prev.filter((x) => x !== c)).sort() as BroadcastChannel[])

  const check = () => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = "Write a short title."
    if (!body.trim()) e.body = "Write the message."
    if (!channels.length) e.channels = "Choose how to send it."
    if (when === "later" && !sendAt) e.sendAt = "Pick a date and time."
    setErrors(e)
    if (Object.keys(e).length) return
    if (total === 0) {
      setErrors({ segment: "Nobody in this group can get it yet. Pick another group or channel." })
      return
    }
    setConfirming(true)
  }

  const send = () =>
    startTransition(async () => {
      const result = await createBroadcastAction({ restaurantId, segment, channels, title, body, when, sendAt })
      setConfirming(false)
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? "Saved.")
      setTitle("")
      setBody("")
      setWhen("now")
      setSendAt("")
      setErrors({})
    })

  if (nothingConfigured) {
    return (
      <p className="rounded-2xl border bg-white p-5 text-sm text-muted-foreground">
        Notifications and email aren&apos;t set up on Mooko yet, so broadcasts can&apos;t be sent.
      </p>
    )
  }

  return (
    <form
      className="space-y-6 rounded-2xl border bg-white p-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        check()
      }}
    >
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Who gets it</legend>
        {segments.map((s) => {
          const c = counts[s]
          return (
            <label
              key={s}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                segment === s ? "border-brand-black bg-muted" : "hover:bg-muted/60",
              )}
            >
              <input
                type="radio"
                name="segment"
                value={s}
                checked={segment === s}
                onChange={() => setSegment(s)}
                className="mt-1 size-4 shrink-0 accent-brand-black"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{SEGMENT_TEXT[s].label}</span>
                <span className="block text-xs text-muted-foreground">{SEGMENT_TEXT[s].hint}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">{c?.guests ?? 0}</span>
            </label>
          )
        })}
        {errors.segment ? <p className="text-sm text-destructive">{errors.segment}</p> : null}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Send by</legend>
        {(["push", "email"] as const).map((c) => (
          <div key={c} className="flex items-start gap-3">
            <Checkbox
              id={`channel-${c}`}
              className="mt-0.5"
              checked={channels.includes(c)}
              disabled={!configured[c]}
              onCheckedChange={(v) => toggle(c, v === true)}
            />
            <Label htmlFor={`channel-${c}`} className="min-w-0 flex-1 text-sm leading-snug font-normal">
              <span className="flex items-center gap-1.5 font-medium">
                {c === "push" ? <BellIcon className="size-4" aria-hidden /> : <MailIcon className="size-4" aria-hidden />}
                {c === "push" ? "Notification" : "Email"}
              </span>
              <span className="block text-xs text-muted-foreground">
                {configured[c] ? `${guests(count?.[c] ?? 0)} in this group` : "Not set up on Mooko yet"}
              </span>
            </Label>
          </div>
        ))}
        {errors.channels ? <p className="text-sm text-destructive">{errors.channels}</p> : null}
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="broadcast-title">Title</Label>
        <Input
          id="broadcast-title"
          value={title}
          maxLength={TITLE_MAX}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Weekend special"
          aria-invalid={!!errors.title}
          className="h-12"
        />
        <p className="flex justify-between gap-2 text-xs text-muted-foreground">
          <span className="text-destructive">{errors.title}</span>
          <span className="tabular-nums">
            {title.length}/{TITLE_MAX}
          </span>
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="broadcast-body">Message</Label>
        <Textarea
          id="broadcast-body"
          value={body}
          maxLength={BODY_MAX}
          rows={3}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Two pizzas for the price of one, Friday to Sunday."
          aria-invalid={!!errors.body}
        />
        <p className="flex justify-between gap-2 text-xs text-muted-foreground">
          <span className="text-destructive">{errors.body}</span>
          <span className="tabular-nums">
            {body.length}/{BODY_MAX}
          </span>
        </p>
      </div>

      <div aria-hidden className="rounded-2xl bg-muted p-3">
        <p className="mb-2 text-xs font-medium text-muted-foreground">Preview</p>
        <div className="flex gap-3 rounded-xl border bg-white p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-black text-xs font-bold text-brand-lime">
            M
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">
              {restaurantName} · {title.trim() || "Title"}
            </span>
            <span className="line-clamp-3 block text-sm break-words text-muted-foreground">
              {body.trim() || "Your message"}
            </span>
          </span>
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">When</legend>
        <div className={SEGMENTED_TRACK}>
          <button type="button" aria-pressed={when === "now"} className={segmentClass(when === "now")} onClick={() => setWhen("now")}>
            Now
          </button>
          <button
            type="button"
            aria-pressed={when === "later"}
            className={segmentClass(when === "later")}
            onClick={() => setWhen("later")}
          >
            Later
          </button>
        </div>
        {when === "later" ? (
          <div className="space-y-2">
            <Label htmlFor="broadcast-at">Date and time</Label>
            <Input
              id="broadcast-at"
              type="datetime-local"
              value={sendAt}
              min={minLocal}
              max={maxLocal}
              onChange={(e) => setSendAt(e.target.value)}
              aria-invalid={!!errors.sendAt}
              className="h-12"
            />
            {errors.sendAt ? <p className="text-sm text-destructive">{errors.sendAt}</p> : null}
            <p className="text-xs text-muted-foreground">Up to 14 days ahead. You can cancel it before it goes out.</p>
          </div>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Sent between 22:00 and 08:00, it waits until 08:00. Guests who already got 2 offers from you this week are
          skipped.
        </p>
      </fieldset>

      <Button type="submit" className="h-12 w-full" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <SendIcon aria-hidden />}
        {when === "now" ? `Send to ${guests(total)}` : `Schedule for ${guests(total)}`}
      </Button>

      <AlertDialog open={confirming} onOpenChange={(o) => !pending && setConfirming(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{when === "now" ? `Send to ${guests(total)} now?` : `Schedule for ${guests(total)}?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {SEGMENT_TEXT[segment].label}, by {channels.map((c) => (c === "push" ? "notification" : "email")).join(" and ")}.
              {when === "now"
                ? " It can't be stopped once it's sent."
                : " It counts toward the month it goes out in. You can cancel it until then."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Back</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={(e) => {
                e.preventDefault()
                send()
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {when === "now" ? "Send" : "Schedule"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
