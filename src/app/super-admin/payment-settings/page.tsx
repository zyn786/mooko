import type { Metadata } from "next"
import { Suspense } from "react"
import { WalletCardsIcon } from "lucide-react"
import { EmptyState, PageHeader } from "@/components/dashboard/page-states"
import { AdminSectionTabs } from "@/features/super-admin/components/section-tabs"
import { getAdminGate } from "@/features/super-admin/guard"
import { listPaymentMethodsForAdmin } from "@/features/subscriptions/admin-queries"
import { PaymentMethodCard } from "@/features/subscriptions/components/payment-method-card"
import { AdminFormsSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Payment methods" }

export default function PaymentSettingsPage() {
  return (
    <Suspense fallback={<AdminFormsSkeleton tabs />}>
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
      <PageHeader title="Payments" description="Verify owners' manual payments, and manage the accounts they pay into." />
      <AdminSectionTabs section="payments" />
      <p className="-mt-2 mb-5 text-sm text-muted-foreground">
        Bank and wallet accounts shown to restaurant owners on their billing page. Never shown publicly.
      </p>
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
