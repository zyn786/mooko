"use client"

import { useRef, useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { CopyButton } from "@/components/copy-button"
import { FormField, describedBy } from "@/components/form-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatMoney, minorToMajorInput } from "@/lib/money"
import { submitPaymentAction } from "../actions"
import type { BillingData } from "../queries"

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending review",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
}

export function BillingClient({
  restaurantId,
  data,
}: {
  restaurantId: string
  data: BillingData
}) {
  const [planId, setPlanId] = useState<string>("")
  const [methodId, setMethodId] = useState<string>(data.methods[0]?.id ?? "")
  const [file, setFile] = useState<File | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [pending, startTransition] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  const plan = data.plans.find((p) => p.id === planId)
  const method = data.methods.find((m) => m.id === methodId)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFieldErrors({})
    setFormError(null)
    const form = new FormData(e.currentTarget)
    const amount = String(form.get("amount") ?? "")
    const reference = String(form.get("reference") ?? "")
    const paymentDate = String(form.get("paymentDate") ?? "")
    const note = String(form.get("note") ?? "")

    if (!planId) {
      setFormError("Choose a plan.")
      return
    }
    if (!methodId) {
      setFormError("Choose a payment method.")
      return
    }
    if (!amount.trim()) {
      setFieldErrors((p) => ({ ...p, amount: "Enter the amount you paid." }))
      return
    }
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
        currency: method?.currency ?? "PKR",
        reference,
        paymentDate,
        proofPath,
        note,
      })
      if (result.ok) {
        toast.success(result.message ?? "Payment submitted.")
        e.currentTarget.reset()
        setFile(null)
        setPlanId("")
        if (fileRef.current) fileRef.current.value = ""
      } else {
        setFormError(result.error)
        if (result.fieldErrors) setFieldErrors(result.fieldErrors)
      }
    })
  }

  return (
    <div className="space-y-6">
      {/* Plans */}
      <section aria-labelledby="plans-title">
        <h2 id="plans-title" className="font-heading text-lg font-bold">
          Choose a plan
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {data.plans.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPlanId(p.id)}
              aria-pressed={planId === p.id}
              className={cn(
                "pressable rounded-2xl border bg-white p-4 text-left ring-1 ring-black/[0.05] transition-colors",
                planId === p.id ? "border-brand-black ring-2 ring-brand-black" : "hover:border-black/20",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-heading font-bold">{p.name}</span>
                <span className="text-sm font-semibold tabular-nums">{formatMoney(p.priceMinor, p.currency)}</span>
              </span>
              {p.priceYearlyMinor != null ? (
                <span className="mt-1 block text-sm text-muted-foreground tabular-nums">
                  or {formatMoney(p.priceYearlyMinor, p.currency)} / year
                </span>
              ) : null}
              {p.description ? <span className="mt-1 block text-sm text-muted-foreground">{p.description}</span> : null}
            </button>
          ))}
        </div>
      </section>

      {/* Payment methods + submission */}
      <form onSubmit={onSubmit} className="space-y-5">
        <section aria-labelledby="methods-title" className="space-y-3">
          <h2 id="methods-title" className="font-heading text-lg font-bold">
            How to pay
          </h2>
          {data.methods.length === 0 ? (
            <p className="text-sm text-muted-foreground">Payment options are being set up. Check back shortly.</p>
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
                    "rounded-2xl border bg-white p-4 ring-1 ring-black/[0.05]",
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
                            <span key={k} className="flex items-center justify-between gap-2 text-sm">
                              <span className="text-muted-foreground">{k}</span>
                              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
                                {v}
                                <CopyButton value={v} label={`Copy ${k.toLowerCase()}`} />
                              </span>
                            </span>
                          ))}
                        </span>
                      ) : null}
                      {m.instructions ? <span className="mt-2 block text-sm text-muted-foreground">{m.instructions}</span> : null}
                    </span>
                  </label>
                </div>
              )
            })
          )}
        </section>

        <section aria-labelledby="submit-title" className="space-y-4 rounded-2xl border bg-white p-4 ring-1 ring-black/[0.05]">
          <h2 id="submit-title" className="font-heading text-lg font-bold">
            Submit payment details
          </h2>
          <FormField id="amount" label="Amount paid" error={fieldErrors.amount}>
            <Input
              id="amount"
              name="amount"
              inputMode="decimal"
              required
              placeholder={plan ? minorToMajorInput(plan.priceMinor) : "0"}
              defaultValue={plan ? minorToMajorInput(plan.priceMinor) : ""}
              className="h-11 bg-white"
              aria-invalid={fieldErrors.amount ? true : undefined}
              aria-describedby={describedBy("amount", fieldErrors.amount)}
            />
          </FormField>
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
            <Input id="paymentDate" name="paymentDate" type="date" className="h-11 bg-white" />
          </FormField>
          <div className="space-y-2">
            <Label htmlFor="proof">Payment proof (screenshot or PDF)</Label>
            <input
              ref={fileRef}
              id="proof"
              name="proof"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-full file:border-0 file:bg-brand-black file:px-4 file:py-1.5 file:text-sm file:font-semibold file:text-white"
            />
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

      {/* History */}
      <section aria-labelledby="history-title">
        <h2 id="history-title" className="font-heading text-lg font-bold">
          Payment history
        </h2>
        {data.payments.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No payments submitted yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border bg-white p-3 text-sm ring-1 ring-black/[0.05]">
                <span className="min-w-0">
                  <span className="block font-semibold">
                    {formatMoney(p.amountMinor, p.currency)} · {p.planName ?? "Plan"}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {p.transactionReference} · {new Date(p.submittedAt).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" })}
                    {p.rejectionReason ? ` · Rejected: ${p.rejectionReason}` : ""}
                  </span>
                </span>
                <Badge variant="outline" className="shrink-0">
                  {STATUS_LABEL[p.status] ?? p.status}
                </Badge>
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
    body = `${daysLeft} day${daysLeft === 1 ? "" : "s"} remaining · Trial ends ${new Date(sub.trialEndsAt!).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" })}.`
    tone = "trial"
  } else if (grandfathered) {
    title = "Your subscription is active."
    body = `${sub.planName ?? "Plan"} · No expiry (grandfathered account).`
    tone = "active"
  } else if (sub?.status === "active") {
    title = "Your subscription is active."
    body = `${sub.planName ?? "Plan"} · Paid through ${new Date(periodEnd ?? "").toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" })}.`
    tone = "active"
  }
  if (hasPending) {
    title = "Your payment is being reviewed."
    body = "We'll activate your subscription as soon as it's verified. You can submit a new payment only after review."
    tone = "trial"
  }

  return (
    <Card className={cn(tone === "destructive" && "border-destructive/40")}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{body}</CardDescription>
      </CardHeader>
      <CardContent>
        <StatusPills data={data} />
      </CardContent>
    </Card>
  )
}

function StatusPills({ data }: { data: BillingData }) {
  const sub = data.subscription
  if (!sub) return null
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      <Badge variant="outline">Status: {sub.status}</Badge>
      {sub.trialEndsAt ? (
        <Badge variant="outline">
          Trial ends {new Date(sub.trialEndsAt).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" })}
        </Badge>
      ) : null}
      {sub.priceSnapshotMinor != null ? (
        <Badge variant="outline">
          {formatMoney(sub.priceSnapshotMinor, sub.priceSnapshotCurrency ?? "PKR")}
        </Badge>
      ) : null}
    </div>
  )
}
