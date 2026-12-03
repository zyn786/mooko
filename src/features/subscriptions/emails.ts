import "server-only"
import { sendEmail } from "@/lib/email"
import { billingEmailHtml, billingEmailSubject, type BillingEmail } from "./email-templates"

export type { BillingEmail }
export { billingEmailHtml, billingEmailSubject } from "./email-templates"

/** Sends a billing email to the owner. Returns true when actually sent. */
export async function sendBillingEmail(to: string, e: BillingEmail): Promise<boolean> {
  const result = await sendEmail({
    to,
    subject: billingEmailSubject(e),
    html: billingEmailHtml(e),
    text: billingEmailSubject(e),
  })
  return result.sent
}
