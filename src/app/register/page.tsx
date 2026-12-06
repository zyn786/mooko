import type { Metadata } from "next"
import Link from "next/link"
import { cn } from "cn"
import { Logo } from "@/components/brand/logo"
import { PAGE_TITLE } from "@/components/dashboard/page-states"
import { RegisterForm } from "@/features/onboarding/components/register-form"

export const metadata: Metadata = {
  title: "Register your restaurant",
  description: "Create your restaurant's Mooko page: digital menu, Wi-Fi, location and private guest feedback.",
}

/** Bold lime background with a centered white card; registration flow unchanged. */
export default function RegisterPage() {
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
        <h1 className={cn("mt-6", PAGE_TITLE)}>Register your restaurant</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Step 1 of 2 · Tell us who you are. Your page goes live instantly with a 30-day free trial.
        </p>
        <div className="mt-6">
          <RegisterForm />
        </div>
        <p className="mt-6 border-t border-black/5 pt-5 text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="rounded-sm font-semibold text-foreground underline decoration-brand-lime-strong decoration-2 underline-offset-4 transition-colors hover:bg-brand-lime/50 hover:decoration-brand-black"
          >
            Sign in
          </Link>
          .
        </p>
      </div>
    </main>
  )
}
