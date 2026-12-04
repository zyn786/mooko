import type { Metadata } from "next"
import Link from "next/link"
import { AuthShell } from "@/components/auth/auth-shell"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } }

// Mooko V1 uses passwordless email codes, so account recovery = request a new code.
export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="No password to forget"
      description="Mooko signs you in with a one-time code sent to your email. If you still have access to your inbox, you can sign in right away."
      footer={
        <>
          Lost access to your email?{" "}
          <Link href="/#contact" className="font-medium text-foreground underline underline-offset-4">
            Contact support
          </Link>{" "}
          and we&apos;ll help you recover your account.
        </>
      }
    >
      <Button asChild size="lg" className="min-h-12 w-full text-base">
        <Link href="/login">Email me a sign-in code</Link>
      </Button>
    </AuthShell>
  )
}
