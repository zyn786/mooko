import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { AUTH_LINK, AuthShell } from "@/components/auth-shell"
import { FormError } from "@/components/ui/form-error"
import { LoginForm } from "@/features/auth/components/login-form"

export const metadata: Metadata = { title: "Sign in", robots: { index: false } }

/** Sign in with an email one-time code; the OTP flow itself is unchanged. */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell
      title="Sign in to Mooko"
      intro="Enter your work email. We'll send a one-time code, no password needed."
      points={["Menu, codes and feedback in one place", "Analytics over 7, 30 or 90 days", "Your team, each with the right access"]}
      footer={
        <>
          New to Mooko?{" "}
          <Link href="/register" className={AUTH_LINK}>
            Register your restaurant
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        <Suspense fallback={null}>
          <LinkError searchParams={searchParams} />
        </Suspense>
        <LoginForm />
      </div>
    </AuthShell>
  )
}

async function LinkError({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams
  if (params.error !== "link") return null
  return <FormError message="That sign-in link is invalid or has expired. Request a new code below." />
}
