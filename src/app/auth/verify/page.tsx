import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { AuthShell } from "@/components/auth/auth-shell"
import { Skeleton } from "@/components/ui/skeleton"
import { VerifyForm } from "@/features/auth/components/verify-form"
import { readPendingLogin } from "@/features/auth/pending"

export const metadata: Metadata = { title: "Enter your code", robots: { index: false } }

export default function VerifyPage() {
  return (
    <AuthShell
      title="Check your email"
      description={
        <Suspense fallback={<Skeleton className="h-5 w-56" />}>
          <SentTo />
        </Suspense>
      }
      footer={
        <>
          Didn&apos;t get it? Check spam, or{" "}
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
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
      If <span className="font-medium text-foreground break-all">{pending.email}</span> has a
      Mooko account, we sent it a sign-in code.
    </>
  )
}
