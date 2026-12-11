import type { Metadata } from "next"
import Link from "next/link"
import { AUTH_LINK, AuthShell } from "@/components/auth-shell"
import { RegisterForm } from "@/features/onboarding/components/register-form"

export const metadata: Metadata = {
  title: "Register your restaurant",
  description: "Create your restaurant's Mooko page: digital menu, Wi-Fi, location and private guest feedback.",
  alternates: { canonical: "/register" },
}

/** Registration step 1 (account); the flow itself is unchanged. */
export default function RegisterPage() {
  return (
    <AuthShell
      step={[1, 2]}
      title="Register your restaurant"
      intro="Your page goes live today with a 30-day free trial. No credit card."
      points={["Live today, 30-day free trial", "No credit card, no setup fee", "Sign in with an email code, no password"]}
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className={AUTH_LINK}>
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  )
}
