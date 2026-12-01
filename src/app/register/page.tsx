import type { Metadata } from "next"
import Link from "next/link"
import { AuthShell } from "@/components/auth/auth-shell"
import { RegisterForm } from "@/features/onboarding/components/register-form"

export const metadata: Metadata = {
  title: "Register your restaurant",
  description: "Create your restaurant's Mooko page: digital menu, Wi-Fi, location and private guest feedback.",
}

export default function RegisterPage() {
  return (
    <AuthShell
      title="Register your restaurant"
      description="Step 1 of 2 · Tell us who you are. We'll review your restaurant before it goes live."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
            Sign in
          </Link>
          .
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  )
}
