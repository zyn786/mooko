import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { CheckIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { CreateProfileCard } from "@/features/customers/components/create-profile-card"
import { DeleteProfileButton } from "@/features/customers/components/delete-profile-button"
import { ProfileForm } from "@/features/customers/components/profile-form"
import { WhatsAppVerify } from "@/features/customers/components/whatsapp-verify"
import { WalletList } from "@/features/loyalty/components/wallet-list"
import {
  formatWhatsapp,
  getCurrentCustomer,
  isCustomersEnabled,
  isWhatsAppConfigured,
  STAGE_ORDER,
  type CustomerStage,
} from "@/lib/engines/identity"
import { getWallet, isLoyaltyEnabled } from "@/lib/engines/loyalty"

export const metadata: Metadata = { title: "My profile", robots: { index: false, follow: false } }

/**
 * V2 customer profile (M4). Opt-in only: a guest without the cookie sees what a profile is and
 * creates one with a tap. With loyalty on (M5) it also lists the guest's cards, one per restaurant.
 */
export default function MePage() {
  if (!isCustomersEnabled()) notFound()
  return (
    <div className="group min-h-dvh bg-background">
      <header className="safe-px mx-auto max-w-xl py-4 lg:max-w-5xl">
        {/* Without a profile there is one narrow card: the logo lines up with it. */}
        <div className="mx-auto flex items-center group-has-data-narrow:max-w-xl">
          <Logo className="text-[22px]" />
        </div>
      </header>
      <main className="safe-px mx-auto max-w-xl pt-2 pb-10 lg:max-w-5xl">
        <Suspense fallback={<ProfileSkeleton />}>
          <Profile />
        </Suspense>
      </main>
    </div>
  )
}

const STAGE_LABELS: Record<CustomerStage, string> = {
  anonymous: "Profile created",
  identified: "Name added",
  verified: "WhatsApp verified",
  complete: "Email and birthday added",
}

async function Profile() {
  // Per request only (customer cookie): never part of a prerender.
  await connection()
  const customer = await getCurrentCustomer()
  if (!customer) {
    return (
      <div data-narrow className="mx-auto max-w-xl">
        <CreateProfileCard />
      </div>
    )
  }

  const reached = STAGE_ORDER.indexOf(customer.stage)
  const whatsappReady = isWhatsAppConfigured()
  const wallet = isLoyaltyEnabled() ? await getWallet(customer.id) : null

  // Phones and tablets: one column. Desktop: progress and cards left, details and settings right.
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
      <div className="space-y-4">
        <section className="space-y-4 rounded-2xl border bg-white p-6">
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            {customer.name ? `Hi, ${customer.name}` : "Your profile"}
          </h1>
          <ol className="space-y-2" aria-label="Profile progress">
            {STAGE_ORDER.map((stage, i) => {
              const done = i <= reached
              return (
                <li key={stage} className="flex items-center gap-3 text-sm">
                  <span
                    className={
                      done
                        ? "grid size-6 shrink-0 place-items-center rounded-full bg-brand-lime text-brand-black"
                        : "grid size-6 shrink-0 place-items-center rounded-full border border-input"
                    }
                  >
                    {done ? <CheckIcon className="size-4" aria-hidden /> : null}
                  </span>
                  <span className={done ? "font-medium" : "text-muted-foreground"}>
                    {STAGE_LABELS[stage]}
                    <span className="sr-only">{done ? " (done)" : " (not yet)"}</span>
                  </span>
                </li>
              )
            })}
          </ol>
        </section>

        {wallet?.length ? <WalletList cards={wallet} /> : null}
      </div>

      <div className="space-y-4">
        <section className="space-y-4 rounded-2xl border bg-white p-6">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Your details</h2>
          <ProfileForm
            name={customer.name}
            email={customer.email}
            birthMonth={customer.birthMonth}
            birthDay={customer.birthDay}
          />
        </section>

        {whatsappReady || customer.verifiedAt ? (
          <section className="space-y-4 rounded-2xl border bg-white p-6">
            <h2 className="font-heading text-lg font-semibold tracking-tight">WhatsApp number</h2>
            <WhatsAppVerify
              verified={customer.verifiedAt !== null}
              whatsapp={customer.whatsapp ? formatWhatsapp(customer.whatsapp) : null}
            />
          </section>
        ) : null}

        <section className="space-y-3 rounded-2xl border bg-white p-6">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Delete profile</h2>
          <p className="text-sm text-muted-foreground">
            Erases everything above on every browser you used. Restaurants never see your profile.
          </p>
          <DeleteProfileButton />
        </section>
      </div>
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-2" aria-hidden>
      <Skeleton className="h-48 rounded-2xl" />
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  )
}
