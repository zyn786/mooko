import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { cn } from "cn"
import { Logo } from "@/components/brand/logo"
import { PAGE_TITLE } from "@/components/dashboard/page-states"
import { FormError } from "@/components/ui/form-error"
import { LoginForm } from "@/features/auth/components/login-form"

export const metadata: Metadata = { title: "Sign in", robots: { index: false } }

/** Bold lime background with a centered white card; OTP flow unchanged. */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="safe-px relative flex min-h-dvh flex-col items-center justify-center bg-brand-lime py-10">
      {/* Soft tonal shape, barely there */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_0%,rgb(255_255_255/0.4),transparent_60%)]"
      />
      <div className="relative w-full max-w-[26rem] rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgb(17_17_17/0.12)] sm:p-8">
        <Link href="/" aria-label="Mooko home" className="pressable relative hit-target inline-flex">
          <Logo />
        </Link>
        <h1 className={cn("mt-6", PAGE_TITLE)}>Sign in to Mooko</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          We&apos;ll email you a one-time code. No password needed.
        </p>
        <div className="mt-6 space-y-5">
          <Suspense fallback={null}>
            <LinkError searchParams={searchParams} />
          </Suspense>
          <LoginForm />
        </div>
        <p className="mt-6 border-t border-black/5 pt-5 text-sm text-muted-foreground">
          New to Mooko?{" "}
          <Link
            href="/register"
            className="rounded-sm font-semibold text-foreground underline decoration-brand-lime-strong decoration-2 underline-offset-4 transition-colors hover:bg-brand-lime/50 hover:decoration-brand-black"
          >
            Register your restaurant
          </Link>
          .
        </p>
      </div>
    </main>
  )
}

async function LinkError({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams
  if (params.error !== "link") return null
  return <FormError message="That sign-in link is invalid or has expired. Request a new code below." />
}
