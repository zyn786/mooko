"use client"

import { useRef, useState, useTransition } from "react"
import {
  BadgeCheckIcon,
  CheckIcon,
  ChevronDownIcon,
  CircleAlertIcon,
  CreditCardIcon,
  HourglassIcon,
  Loader2Icon,
  ReceiptTextIcon,
  SparklesIcon,
  UploadIcon,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { CopyButton } from "@/components/copy-button"
import { FormField, describedBy } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatMoney, minorToMajorInput } from "@/lib/money"
import { submitPaymentAction } from "../actions"
import { type BillingInterval, type PriceOption, priceOptions } from "../pricing"
import type { BillingData } from "../queries"

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending review",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
}

/** Length of the free trial (matches the signup trial in the database). Used only for the progress bar. */
const TRIAL_DAYS = 30
/** Days a lapsed paid plan stays live (matches has_active_subscription). */
const GRACE_DAYS = 7
/** "3 Jan 2027": unambiguous, unlike 03/01/2027. */
const DATE_OPTS: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }

const STATUS_TONE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900",
  under_review: "bg-amber-100 text-amber-900",
  approved: "bg-brand-lime text-brand-black",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-muted text-muted-foreground",
}

function Step({ n, id, title, hint }: { n: number; id: string; title: string; hint?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-black font-heading text-sm font-bold text-brand-lime">
        {n}
      </span>
      <div>
        <h2 id={id} className="font-heading text-lg leading-7 font-bold">
          {title}
        </h2>
        {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  )
}

type Plan = BillingData["plans"][number]
type Interval = BillingInterval

const INTERVAL_LABEL: Record<Interval, string> = { monthly: "month", yearly: "year", one_time: "one-time" }

function priceLabel(o: PriceOption, currency: string) {
  return o.interval === "one_time"
    ? `${formatMoney(o.amountMinor, currency)} one-time`
    : `${formatMoney(o.amountMinor, currency)} / ${INTERVAL_LABEL[o.interval]}`
}

/** While the plan is paid up, "Choose a plan" and "How to pay" sit closed under one summary row. */
function RenewDetails({ collapsed, children }: { collapsed: boolean; children: React.ReactNode }) {
  if (!collapsed) return <>{children}</>
  return (
    <details className="group rounded-2xl border bg-white">
      <summary className="pressable flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden sm:px-5">
        Renew or change your plan
        <ChevronDownIcon
          className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <div className="space-y-6 border-t px-4 py-5 sm:px-5">{children}</div>
    </details>
  )
}

export function BillingClient({ restaurantId, data }: { restaurantId: string; data: BillingData }) {
  const [planId, setPlanId] = useState<string>("")
  const [billingInterval, setBillingInterval] = useState<Interval | null>(null)
  const [methodId, setMethodId] = useState<string>(data.methods[0]?.id ?? "")
  const [file, setFile] = useState<File | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [pending, startTransition] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  const plan = data.plans.find((p) => p.id === planId)
  const options = plan ? priceOptions(plan) : []
  const option = options.find((o) => o.interval === billingInterval) ?? options[0]
  const method = data.methods.find((m) => m.id === methodId)
  const hasOpenPayment = data.payments.some((p) => p.status === "pending" || p.status === "under_review")
  const periodEnd = data.subscription?.currentPeriodEnd ? new Date(data.subscription.currentPeriodEnd).getTime() : null
  // Paid up: the plan picker and payment steps fold away until the owner wants to renew or change.
  const paidUp = data.subscription?.status === "active" && periodEnd !== null && periodEnd > data.now && !hasOpenPayment

  function choosePlan(p: Plan) {
    setPlanId(p.id)
    setBillingInterval(priceOptions(p)[0]?.interval ?? null)
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFieldErrors({})
    setFormError(null)
    // Keep the element: React clears e.currentTarget once the handler yields (await).
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    const reference = String(form.get("reference") ?? "")
    const paymentDate = String(form.get("paymentDate") ?? "")
    const note = String(form.get("note") ?? "")

    if (!plan || !option) {
      setFormError("Choose a plan.")
      return
    }
    if (!methodId) {
      setFormError("Choose a payment method.")
      return
    }
    // The amount is fixed by the plan; the server re-checks it against the plan price.
    const amount = minorToMajorInput(option.amountMinor)
    if (reference.trim().length < 3) {
      setFieldErrors((p) => ({ ...p, reference: "Enter the transaction/reference ID." }))
      return
    }

    // Upload proof first (private bucket), then submit the verification request.
    let proofPath = ""
    if (file) {
      setUploading(true)
      try {
        const fd = new FormData()
        fd.append("file", file)
        fd.append("restaurantId", restaurantId)
        const res = await fetch("/api/payments/proof", { method: "POST", body: fd })
        const body = (await res.json()) as { path?: string; error?: string }
        if (!res.ok || !body.path) {
          setFormError(body.error ?? "Upload failed. Try again.")
          setUploading(false)
          return
        }
        proofPath = body.path
      } catch {
        setFormError("Upload failed. Try again.")
        setUploading(false)
        return
      }
      setUploading(false)
    }

    startTransition(async () => {
      const result = await submitPaymentAction({
        restaurantId,
        planId,
        methodId,
        amount,
        currency: plan.currency,
        interval: option.interval,
        reference,
        paymentDate,
        proofPath,
        note,
      })
      if (result.ok) {
        toast.success(result.message ?? "Payment submitted.")
        formEl.reset()
        setFile(null)
        setPlanId("")
        setBillingInterval(null)
        if (fileRef.current) fileRef.current.value = ""
      } else {
        setFormError(result.error)
        if (result.fieldErrors) setFieldErrors(result.fieldErrors)
      }
    })
  }

  return (
    <div className="space-y-6">
      <RenewDetails collapsed={paidUp}>
      {/* Plans */}
      <section aria-labelledby="plans-title">
        <Step n={1} id="plans-title" title="Choose a plan" hint="Pick a plan to see the exact amount to pay." />
        {data.plans.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed bg-white p-6 text-center text-sm text-muted-foreground">
            Plans are being set up. Check back shortly.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {data.plans.map((p) => {
              const [first, ...rest] = priceOptions(p)
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => choosePlan(p)}
                  aria-pressed={planId === p.id}
                  className={cn(
                    "pressable relative rounded-2xl border bg-white p-5 text-left border transition-colors",
                    planId === p.id ? "border-brand-black bg-brand-lime/25 ring-2 ring-brand-black" : "hover:border-black/20",
                  )}
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="flex items-center gap-2 font-heading text-lg font-bold">
                      {p.name}
                      {planId === p.id ? (
                        <span className="grid size-5 place-items-center rounded-full bg-brand-black text-brand-lime">
                          <CheckIcon className="size-3" aria-hidden />
                        </span>
                      ) : null}
                    </span>
                    {first ? <span className="text-sm font-semibold tabular-nums">{priceLabel(first, p.currency)}</span> : null}
                  </span>
                  {rest.map((o) => (
                    <span key={o.interval} className="mt-1 block text-sm text-muted-foreground tabular-nums">
                      or {priceLabel(o, p.currency)}
                    </span>
                  ))}
                  {p.description ? <span className="mt-1 block text-sm text-muted-foreground">{p.description}</span> : null}
                  {p.features.length > 0 ? (
                    <span className="mt-3 block space-y-1">
                      {p.features.map((f) => (
                        <span key={f} className="flex items-start gap-2 text-sm">
                          <CheckIcon className="mt-0.5 size-4 shrink-0 text-brand-black" aria-hidden />
                          <span>{f}</span>
                        </span>
                      ))}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        )}
      </section>

      {hasOpenPayment ? (
        <p className="flex items-start gap-3 rounded-2xl bg-white p-4 text-sm text-muted-foreground border">
          <HourglassIcon className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
          Your payment is being reviewed. You can submit a new payment once the review is finished.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <section aria-labelledby="methods-title" className="space-y-3">
            <Step
              n={2}
              id="methods-title"
              title="How to pay"
              hint="Send the amount by bank transfer or mobile wallet, then keep the transaction ID."
            />
            {data.methods.length === 0 ? (
              <p className="flex items-center gap-3 rounded-2xl border border-dashed bg-white p-5 text-sm text-muted-foreground">
                <CreditCardIcon className="size-5 shrink-0" aria-hidden />
                Payment options are being set up. Check back shortly.
              </p>
            ) : (
              data.methods.map((m) => {
                const active = methodId === m.id
                const rows = [
                  m.accountHolder ? ["Account holder", m.accountHolder] : null,
                  m.bankName ? ["Bank", m.bankName] : null,
                  m.accountNumber ? ["Account number", m.accountNumber] : null,
                  m.iban ? ["IBAN", m.iban] : null,
                  m.walletNumber ? ["Wallet number", m.walletNumber] : null,
                ].filter(Boolean) as [string, string][]
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "rounded-2xl border bg-white p-4 border",
                      active && "border-brand-black ring-2 ring-brand-black",
                    )}
                  >
                    <label className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="method"
                        checked={active}
                        onChange={() => setMethodId(m.id)}
                        className="mt-1 size-4 accent-brand-black"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="font-semibold">{m.name}</span>
                        {m.provider ? <span className="ml-2 text-xs text-muted-foreground">{m.provider}</span> : null}
                        {rows.length > 0 ? (
                          <span className="mt-2 block space-y-1.5">
                            {rows.map(([k, v]) => (
                              <span key={k} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2 text-sm">
                                <span className="min-w-0 flex-1">
                                  <span className="block text-xs text-muted-foreground">{k}</span>
                                  <span className="block font-medium break-all tabular-nums">{v}</span>
                                </span>
                                <CopyButton value={v} label={`Copy ${k.toLowerCase()}`} iconOnly />
                              </span>
                            ))}
                          </span>
                        ) : null}
                        {m.instructions ? (
                          <span className="mt-2 block text-sm text-muted-foreground">{m.instructions}</span>
                        ) : null}
                      </span>
                    </label>
                  </div>
                )
              })
            )}
          </section>

          <section aria-labelledby="submit-title" className="space-y-4 rounded-2xl bg-white p-5 border sm:p-6">
            <Step
              n={3}
              id="submit-title"
              title="Submit payment details"
              hint="We verify it and activate your plan, usually within one working day."
            />
            {options.length > 1 ? (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Billing</legend>
                <div className="flex flex-wrap gap-2">
                  {options.map((o) => (
                    <label
                      key={o.interval}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-full border bg-white px-3 py-2 text-sm",
                        option?.interval === o.interval && "border-brand-black ring-1 ring-brand-black",
                      )}
                    >
                      <input
                        type="radio"
                        name="interval"
                        checked={option?.interval === o.interval}
                        onChange={() => setBillingInterval(o.interval)}
                        className="size-4 accent-brand-black"
                      />
                      <span className="tabular-nums">{priceLabel(o, plan?.currency ?? "PKR")}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
            <FormField id="amount" label="Amount to pay" error={fieldErrors.amount}>
              <Input
                id="amount"
                name="amount"
                readOnly
                value={plan && option ? formatMoney(option.amountMinor, plan.currency) : ""}
                placeholder="Choose a plan above"
                className="h-11 bg-muted/40 tabular-nums"
                aria-invalid={fieldErrors.amount ? true : undefined}
                aria-describedby={describedBy("amount", fieldErrors.amount)}
              />
            </FormField>
            {plan && method && method.currency !== plan.currency ? (
              <p className="text-sm text-destructive">
                {method.name} accepts {method.currency}; this plan is billed in {plan.currency}. Choose another method.
              </p>
            ) : null}
            <FormField id="reference" label="Transaction / reference ID" error={fieldErrors.reference}>
              <Input
                id="reference"
                name="reference"
                required
                autoComplete="off"
                placeholder="e.g. TID-123456789"
                className="h-11 bg-white"
                aria-invalid={fieldErrors.reference ? true : undefined}
                aria-describedby={describedBy("reference", fieldErrors.reference)}
              />
            </FormField>
            <FormField id="paymentDate" label="Payment date">
              <Input id="paymentDate" name="paymentDate" type="date" className="h-11 bg-white sm:max-w-56" />
            </FormField>
            <div className="space-y-2">
              <Label htmlFor="proof">Payment proof (screenshot or PDF)</Label>
              <label
                htmlFor="proof"
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-4 transition-colors hover:border-brand-black/30 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  file ? "border-brand-lime-strong/60 bg-brand-lime/15" : "border-black/10 bg-muted/30",
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white border">
                  <UploadIcon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 text-sm">
                  <span className="block font-medium break-all">{file ? file.name : "Choose a file"}</span>
                  <span className="block text-xs text-muted-foreground">
                    JPG, PNG, WebP or PDF. Optional, but speeds up review.
                  </span>
                </span>
                <input
                  ref={fileRef}
                  id="proof"
                  name="proof"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            </div>
            <FormField id="note" label="Notes (optional)">
              <Textarea id="note" name="note" rows={2} placeholder="Anything the reviewer should know" className="bg-white" />
            </FormField>
            <FormError message={formError} />
            <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={pending || uploading}>
              {(pending || uploading) && <Loader2Icon className="animate-spin" aria-hidden />}
              {uploading ? "Uploading proof…" : pending ? "Submitting…" : "Submit for verification"}
            </Button>
          </section>
        </form>
      )}
      </RenewDetails>

      {/* History */}
      <section aria-labelledby="history-title">
        <h2 id="history-title" className="flex items-center gap-2 font-heading text-lg font-bold">
          <ReceiptTextIcon className="size-5" aria-hidden /> Payment history
        </h2>
        {data.payments.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed bg-white p-6 text-center text-sm text-muted-foreground">
            No payments submitted yet. Payments you submit appear here with their review status.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.payments.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 text-sm border"
              >
                <span className="min-w-0">
                  <span className="block font-semibold">
                    {formatMoney(p.amountMinor, p.currency)} · {p.planName ?? "Plan"}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {p.transactionReference} · {new Date(p.submittedAt).toLocaleDateString("en-GB", DATE_OPTS)}
                    {p.rejectionReason ? ` · Rejected: ${p.rejectionReason}` : ""}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                    STATUS_TONE[p.status] ?? "bg-muted text-muted-foreground",
                  )}
                >
                  {STATUS_LABEL[p.status] ?? p.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export function TrialCard({ data, now }: { data: BillingData; now: number }) {
  const sub = data.subscription
  const trialEnd = sub?.trialEndsAt ? new Date(sub.trialEndsAt).getTime() : null
  const periodEnd = sub?.currentPeriodEnd ? new Date(sub.currentPeriodEnd).getTime() : null
  const daysLeft =
    sub?.status === "trialing" && trialEnd
      ? Math.max(0, Math.ceil((trialEnd - now) / 86_400_000))
      : sub?.status === "active" && periodEnd
        ? Math.max(0, Math.ceil((periodEnd - now) / 86_400_000))
        : null
  const hasPending = data.payments.some((p) => p.status === "pending" || p.status === "under_review")

  let title = "Your Mooko subscription has expired."
  let body = "Choose a plan and submit your payment to bring your restaurant experience back online."
  let tone = "destructive"
  const grandfathered =
    sub?.status === "active" && sub.priceSnapshotMinor == null && periodEnd != null && periodEnd - now > 10 * 365 * 86_400_000
  if (sub?.status === "trialing") {
    title = "Your Mooko free trial is active."
    body = `${daysLeft} day${daysLeft === 1 ? "" : "s"} remaining · Trial ends ${new Date(sub.trialEndsAt!).toLocaleDateString("en-GB", DATE_OPTS)}.`
    tone = "trial"
  } else if (grandfathered) {
    title = "Your subscription is active."
    body = `${sub.planName ?? "Plan"} · No expiry (grandfathered account).`
    tone = "active"
  } else if (sub?.status === "suspended") {
    title = "Your subscription is suspended."
    body =
      "Your page is offline and guests see a 'temporarily unavailable' message. Submit a payment below or contact us to reactivate."
    tone = "destructive"
  } else if ((sub?.status === "past_due" || sub?.status === "active") && periodEnd != null && periodEnd <= now) {
    // Overdue: live for a 7-day grace period after the due date, then unavailable.
    const graceEnd = periodEnd + GRACE_DAYS * 86_400_000
    if (graceEnd > now) {
      title = "Your payment is overdue."
      body = `Your page stays online until ${new Date(graceEnd).toLocaleDateString("en-GB", DATE_OPTS)}. Submit your payment below to avoid any interruption.`
      tone = "overdue"
    }
  } else if (sub?.status === "active" || sub?.status === "past_due") {
    title = "Your subscription is active."
    body =
      periodEnd != null
        ? `${sub.planName ?? "Plan"} · Paid through ${new Date(periodEnd).toLocaleDateString("en-GB", DATE_OPTS)}.`
        : `${sub.planName ?? "Plan"} · No end date.`
    tone = "active"
  }
  if (hasPending) {
    title = "Your payment is being reviewed."
    body = "We'll activate your subscription as soon as it's verified. You can submit a new payment only after review."
    tone = "trial"
  }

  const styles = {
    destructive: { wrap: "bg-red-50 ring-red-200 text-red-950", icon: "bg-red-600 text-white", Icon: CircleAlertIcon },
    trial: {
      wrap: "bg-brand-lime ring-brand-lime-strong/40 text-brand-black",
      icon: "bg-brand-black text-brand-lime",
      Icon: SparklesIcon,
    },
    active: { wrap: "bg-brand-black ring-black text-white", icon: "bg-brand-lime text-brand-black", Icon: BadgeCheckIcon },
    review: { wrap: "bg-amber-50 ring-amber-200 text-amber-950", icon: "bg-amber-500 text-white", Icon: HourglassIcon },
    overdue: { wrap: "bg-amber-50 ring-amber-200 text-amber-950", icon: "bg-amber-500 text-white", Icon: CircleAlertIcon },
  }[hasPending ? "review" : (tone as "destructive" | "trial" | "active" | "overdue")]
  const trialPct =
    sub?.status === "trialing" && daysLeft !== null ? Math.min(100, Math.round((daysLeft / TRIAL_DAYS) * 100)) : null

  return (
    <section className={cn("rise relative overflow-hidden rounded-2xl p-5 ring-1 sm:p-6 [--i:1]", styles.wrap)}>
      {tone === "active" && !hasPending ? (
        <span
          aria-hidden
          className="pointer-events-none absolute -right-16 -bottom-24 size-64 rounded-full bg-brand-lime/25 blur-3xl"
        />
      ) : null}
      <div className="relative flex items-start gap-4">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", styles.icon)}>
          <styles.Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-lg font-bold text-balance sm:text-xl">{title}</h2>
          <p className={cn("mt-1 text-sm", tone === "active" && !hasPending ? "text-white/70" : "opacity-80")}>{body}</p>
          {trialPct !== null && !hasPending ? (
            <div className="mt-4 max-w-sm">
              <div className="flex justify-between text-xs font-semibold">
                <span>
                  {daysLeft} of {TRIAL_DAYS} days left
                </span>
                <span className="opacity-70">{trialPct}%</span>
              </div>
              <span
                className="mt-1.5 block h-2 overflow-hidden rounded-full bg-black/10"
                role="progressbar"
                aria-label="Trial days left"
                aria-valuemin={0}
                aria-valuemax={TRIAL_DAYS}
                aria-valuenow={daysLeft ?? 0}
              >
                <span className="block h-full rounded-full bg-brand-black" style={{ width: `${trialPct}%` }} />
              </span>
            </div>
          ) : null}
          <StatusPills data={data} inverted={tone === "active" && !hasPending} />
        </div>
      </div>
    </section>
  )
}

const SUB_STATUS: Record<string, string> = {
  trialing: "Free trial",
  active: "Active",
  past_due: "Payment due",
  expired: "Expired",
  cancelled: "Cancelled",
  suspended: "Suspended",
}

function StatusPills({ data, inverted }: { data: BillingData; inverted: boolean }) {
  const sub = data.subscription
  if (!sub) return null
  const pill = cn(
    "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
    inverted ? "bg-white/10 text-white ring-1 ring-white/15" : "bg-white/70 ring-1 ring-black/10",
  )
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <span className={pill}>Status: {SUB_STATUS[sub.status] ?? sub.status}</span>
      {sub.planName ? <span className={pill}>{sub.planName}</span> : null}
      {sub.trialEndsAt && sub.status === "trialing" ? (
        <span className={pill}>Trial ends {new Date(sub.trialEndsAt).toLocaleDateString("en-GB", DATE_OPTS)}</span>
      ) : null}
      {sub.priceSnapshotMinor != null ? (
        <span className={cn(pill, "tabular-nums")}>
          {formatMoney(sub.priceSnapshotMinor, sub.priceSnapshotCurrency ?? "PKR")}
        </span>
      ) : null}
    </div>
  )
}
