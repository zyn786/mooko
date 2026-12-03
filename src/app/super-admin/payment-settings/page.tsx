import type { Metadata } from "next"
import { Suspense } from "react"
import { WalletCardsIcon } from "lucide-react"
import { EmptyState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { getAdminGate } from "@/features/super-admin/guard"
import { listPaymentMethodsForAdmin } from "@/features/subscriptions/admin-queries"
import { PaymentMethodCard } from "@/features/subscriptions/components/payment-method-card"

export const metadata: Metadata = { title: "Payment settings" }

export default function PaymentSettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}

async function Content() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const methods = await listPaymentMethodsForAdmin()

  return (
    <>
      <PageHeader
        title="Payment settings"
        description="Manual payment methods shown to restaurant owners. Never shown publicly."
      />
      {methods.length === 0 ? (
        <EmptyState
          icon={<WalletCardsIcon className="size-5" aria-hidden />}
          title="No payment methods yet"
          body="Add one below — owners need it to submit payments."
        />
      ) : (
        <div className="space-y-4">
          {methods.map((m) => (
            <PaymentMethodCard key={m.id} method={m} />
          ))}
        </div>
      )}
      <div className="mt-6">
        <PaymentMethodCard
          method={{
            id: "",
            name: "",
            provider: null,
            accountHolder: null,
            bankName: null,
            accountNumber: null,
            iban: null,
            walletNumber: null,
            instructions: null,
            currency: "PKR",
            isActive: true,
            sortOrder: methods.length,
            payments: 0,
          }}
        />
      </div>
    </>
  )
}
