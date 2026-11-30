import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { AuthShell } from "@/components/auth/auth-shell"
import { FormError } from "@/components/ui/form-error"
import { LoginForm } from "@/features/auth/components/login-form"

export const metadata: Metadata = { title: "Sign in", robots: { index: false } }

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell
      title="Sign in to Mooko"
      description="We'll email you a one-time code. No password needed."
      footer={
        <>
          Mooko accounts are created by invitation. Restaurant owner without an invite?{" "}
          <Link href="/contact" className="font-medium text-foreground underline underline-offset-4">
            Contact us
          </Link>
          .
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
