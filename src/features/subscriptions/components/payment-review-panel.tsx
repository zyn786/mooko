"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { notePaymentAction, reviewPaymentAction, startReviewAction } from "../admin-actions"
import type { AdminPaymentRow } from "../admin-queries"

export function PaymentReviewPanel({ payment }: { payment: AdminPaymentRow }) {
  const [reason, setReason] = useState("")
  const [note, setNote] = useState(payment.internalNote ?? "")
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  // Approving activates the plan and emails the owner: one deliberate step more.
  const [confirmApprove, setConfirmApprove] = useState(false)

  const reviewable = payment.status === "pending" || payment.status === "under_review"

  function review(approve: boolean) {
    if (!approve && reason.trim().length === 0) {
      setError("A rejection reason is required.")
      return
    }
    setError(null)
    startTransition(async () => {
      const result = await reviewPaymentAction({ paymentId: payment.id, approve, reason })
      if (result.ok) toast.success(result.message ?? "Done.")
      else setError(result.error)
    })
  }

  function startReview() {
    setError(null)
    startTransition(async () => {
      const result = await startReviewAction({ paymentId: payment.id })
      if (result.ok) toast.success(result.message ?? "Marked.")
      else setError(result.error)
    })
  }

  function saveNote() {
    setError(null)
    startTransition(async () => {
      const result = await notePaymentAction({ paymentId: payment.id, note })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else setError(result.error)
    })
  }

  const amount = new Intl.NumberFormat("en-PK", { style: "currency", currency: payment.currency, currencyDisplay: "code" }).format(
    payment.amountMinor / 100,
  )
  const rows: [string, React.ReactNode][] = [
    ["Amount", amount],
    [
      "Transaction reference",
      <span key="ref" className="font-mono text-xs">
        {payment.transactionReference}
      </span>,
    ],
    ["Payment date", payment.paymentDate ?? "—"],
    ["Submitted", new Date(payment.submittedAt).toLocaleString("en-GB", { timeZone: "Asia/Karachi" })],
    ["Method", payment.method?.name ?? "—"],
    ["Plan", `${payment.plan?.name ?? "—"} (${payment.billingInterval.replace("_", "-")})`],
    ["Owner note", payment.submitterNote ?? "—"],
  ]

  return (
    <div className="space-y-6">
      <dl className="grid gap-4 rounded-2xl bg-white p-4 border sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="text-sm">
            <dt className="text-xs tracking-wide text-muted-foreground uppercase">{k}</dt>
            <dd className="mt-1 font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      {payment.proofStoragePath ? (
        <Button asChild variant="outline" className="h-11 bg-white">
          <a href={`/api/admin/payments/${payment.id}/proof`} target="_blank" rel="noopener noreferrer">
            View payment proof ↗
          </a>
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">No proof uploaded.</p>
      )}

      <FormError message={error} />

      {reviewable ? (
        <div className="space-y-4 rounded-2xl border bg-white p-4 border">
          <h2 className="font-heading font-bold">Decision</h2>
          {payment.status === "pending" ? (
            <Button variant="outline" className="h-11 bg-white" onClick={startReview} disabled={pending}>
              {pending && <Loader2Icon className="animate-spin" aria-hidden />} Start review
            </Button>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="reason">Rejection reason (required to reject)</Label>
            <Textarea id="reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="bg-white" />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="h-11 flex-1" onClick={() => setConfirmApprove(true)} disabled={pending}>
              {pending && <Loader2Icon className="animate-spin" aria-hidden />} Approve &amp; activate
            </Button>
            <Button variant="destructive" className="h-11 flex-1" onClick={() => review(false)} disabled={pending}>
              {pending && <Loader2Icon className="animate-spin" aria-hidden />} Reject
            </Button>
          </div>
          <ConfirmDialog
            open={confirmApprove}
            onOpenChange={setConfirmApprove}
            title={`Approve ${amount} from ${payment.restaurant?.name ?? "this restaurant"}?`}
            description={`Only if the money is in the account. This activates ${payment.plan?.name ?? "the plan"} (${payment.billingInterval.replace("_", "-")}) at once and emails the owner.`}
            confirmLabel="Approve & activate"
            onConfirm={() => review(true)}
          />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {payment.status === "approved" &&
            `Approved ${payment.reviewedAt ? new Date(payment.reviewedAt).toLocaleString("en-GB", { timeZone: "Asia/Karachi" }) : ""}.`}
          {payment.status === "rejected" && payment.rejectionReason ? `Rejected: ${payment.rejectionReason}` : null}
        </p>
      )}

      <div className="space-y-3 rounded-2xl border bg-white p-4 border">
        <h2 className="font-heading font-bold">Internal note</h2>
        <Textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="bg-white"
          placeholder="Not visible to the owner"
        />
        <Button variant="outline" className="h-11 bg-white" onClick={saveNote} disabled={pending}>
          {pending && <Loader2Icon className="animate-spin" aria-hidden />} Save note
        </Button>
      </div>

      {payment.restaurant ? (
        <p className="text-sm">
          <Link
            href={`/super-admin/restaurants/${payment.restaurant.id}`}
            className="underline underline-offset-4 hover:text-foreground"
          >
            Open {payment.restaurant.name} in admin →
          </Link>
        </p>
      ) : null}
    </div>
  )
}
