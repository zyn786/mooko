import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronLeftIcon } from "lucide-react"
import { PageHeader } from "@/components/dashboard/page-states"
import { getAdminGate } from "@/features/super-admin/guard"
import { PaymentReviewPanel } from "@/features/subscriptions/components/payment-review-panel"
import { getPaymentForAdmin } from "@/features/subscriptions/admin-queries"
import { AdminPaymentSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Payment review" }

export default function PaymentDetailPage({ params }: PageProps<"/super-admin/payments/[id]">) {
  return (
    <Suspense fallback={<AdminPaymentSkeleton />}>
      <Detail params={params} />
    </Suspense>
  )
}

async function Detail({ params }: Pick<PageProps<"/super-admin/payments/[id]">, "params">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const { id } = await params
  const payment = await getPaymentForAdmin(id)
  if (!payment) {
    return (
      <>
        <PageHeader title="Payment review" />
        <p className="text-sm text-muted-foreground">Payment not found.</p>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={`Payment · ${payment.restaurant?.name ?? payment.transactionReference}`}
        description="Review the manual payment submission."
      />
      <Link
        href="/super-admin/payments"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeftIcon className="size-4" aria-hidden /> Back to payments
      </Link>
      <PaymentReviewPanel payment={payment} />
    </>
  )
}
