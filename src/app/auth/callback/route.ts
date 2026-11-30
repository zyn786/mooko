import type { EmailOtpType } from "@supabase/supabase-js"
import { NextResponse, type NextRequest } from "next/server"
import { activatePendingInvites } from "@/features/auth/invites"
import { safeNextPath } from "@/lib/navigation"
import { createClient } from "@/lib/supabase/server"

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "email",
  "magiclink",
  "invite",
  "recovery",
  "signup",
  "email_change",
])

/**
 * Completes email-link sign-in. Supports both:
 *  - PKCE links:      ?code=...
 *  - token-hash links ?token_hash=...&type=...  (custom email templates)
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const next = safeNextPath(searchParams.get("next"))
  const code = searchParams.get("code")
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null

  const supabase = await createClient()

  let signedIn = false
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    signedIn = !error
  } else if (tokenHash && type && EMAIL_OTP_TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
    signedIn = !error
  }

  if (signedIn) {
    await activatePendingInvites(supabase)
    return NextResponse.redirect(new URL(next, origin))
  }

  return NextResponse.redirect(new URL("/login?error=link", origin))
}
