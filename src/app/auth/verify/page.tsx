import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { AUTH_LINK, AuthShell } from "@/components/auth-shell"
import { VerifyForm } from "@/features/auth/components/verify-form"
import { readPendingLogin } from "@/features/auth/pending"

export const metadata: Metadata = { title: "Enter your code", robots: { index: false } }

/** Same AuthShell as sign-in / register (owner 2026-12-11); OTP flow unchanged. */
export default function VerifyPage() {
  return (
    <AuthShell
      title="Check your email"
      intro={
        <Suspense fallback={<span aria-hidden className="inline-block h-5 w-56 animate-pulse rounded-md bg-black/[0.06] align-middle" />}>
          <SentTo />
        </Suspense>
      }
      points={["Sign in with an email code, no password", "Each code works only once"]}
      footer={
        <>
          Didn&apos;t get it? Check spam, or{" "}
          <Link href="/login" className={AUTH_LINK}>
            request a new code
          </Link>
          .
        </>
      }
    >
      <VerifyForm />
    </AuthShell>
  )
}

async function SentTo() {
  const pending = await readPendingLogin()
  if (!pending) redirect("/login")
  return (
    <>
      If <span className="font-semibold break-all text-foreground">{pending.email}</span> has a Mooko account, we sent it a sign-in code.
    </>
  )
}
