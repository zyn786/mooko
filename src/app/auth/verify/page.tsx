import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { cn } from "cn"
import { Logo } from "@/components/brand/logo"
import { PAGE_TITLE } from "@/components/dashboard/page-states"
import { Skeleton } from "@/components/ui/skeleton"
import { VerifyForm } from "@/features/auth/components/verify-form"
import { readPendingLogin } from "@/features/auth/pending"

export const metadata: Metadata = { title: "Enter your code", robots: { index: false } }

/** Bold lime background with a centered white card; OTP flow unchanged. */
export default function VerifyPage() {
  return (
    <main className="safe-px relative flex min-h-dvh flex-col items-center justify-center bg-brand-lime py-10">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_0%,rgb(255_255_255/0.4),transparent_60%)]"
      />
      <div className="relative w-full max-w-[26rem] rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgb(17_17_17/0.12)] sm:p-8">
        <Link href="/" aria-label="Mooko home" className="pressable relative hit-target inline-flex">
          <Logo />
        </Link>
        <h1 className={cn("mt-6", PAGE_TITLE)}>Check your email</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          <Suspense fallback={<Skeleton className="h-5 w-56" />}>
            <SentTo />
          </Suspense>
        </p>
        <div className="mt-6">
          <VerifyForm />
        </div>
        <p className="mt-6 border-t border-black/5 pt-5 text-sm text-muted-foreground">
          Didn&apos;t get it? Check spam, or{" "}
          <Link
            href="/login"
            className="rounded-sm font-semibold text-foreground underline decoration-brand-lime-strong decoration-2 underline-offset-4 transition-colors hover:bg-brand-lime/50 hover:decoration-brand-black"
          >
            request a new code
          </Link>
          .
        </p>
      </div>
    </main>
  )
}

async function SentTo() {
  const pending = await readPendingLogin()
  if (!pending) redirect("/login")
  return (
    <>
      If <span className="font-medium text-foreground break-all">{pending.email}</span> has a Mooko account, we sent it a sign-in
      code.
    </>
  )
}
