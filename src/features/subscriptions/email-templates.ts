import { escapeHtml } from "@/lib/email-escape"

// Read directly (not via config/env) so this module stays testable without env setup.
const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "https://mooko.app").replace(/\/$/, "")

export type BillingEmail =
  | { kind: "trial_reminder"; days: number; endsAt: Date; name: string }
  | { kind: "trial_expired"; name: string }
  | { kind: "paid_reminder"; days: number; endsAt: Date; name: string }
  | { kind: "subscription_expired"; name: string }
  | { kind: "payment_submitted"; ref: string; amount: string; name: string }
  | { kind: "payment_approved"; plan: string; name: string }
  | { kind: "payment_rejected"; reason: string; name: string }
  | { kind: "subscription_activated"; plan: string; until: Date; name: string }
  | { kind: "subscription_renewed"; plan: string; until: Date; name: string }
  | { kind: "admin_payment_submitted"; paymentId: string; ref: string; amount: string; plan: string; name: string }

/** Brand email shell: white background, black text, electric lime accents. */
function baseEmail({
  title,
  intro,
  rows = [],
  cta,
}: {
  title: string
  intro: string
  rows?: [string, string][]
  cta?: { label: string; href: string }
}) {
  const rowHtml = rows
    .map(
      ([k, v]) => `
      <tr>
        <td style="padding:8px 0;color:#70756D;font-size:13px;border-bottom:1px solid #E8EAE5">${escapeHtml(k)}</td>
        <td style="padding:8px 0;font-size:13px;border-bottom:1px solid #E8EAE5;text-align:right">${escapeHtml(v)}</td>
      </tr>`,
    )
    .join("")
  const ctaHtml = cta
    ? `<a href="${cta.href}" style="display:inline-block;background:#C7F36B;color:#111111;font-weight:700;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:14px">${escapeHtml(cta.label)}</a>`
    : ""
  return `<!doctype html>
<html>
<body style="margin:0;background:#F8F9F6;padding:32px 16px;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto">
    <tr><td style="font-size:20px;font-weight:800;color:#111111;letter-spacing:-0.02em">
      MOOKO<span style="color:#111111">.</span>
      <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#C7F36B;margin-left:2px"></span>
    </td></tr>
    <tr><td style="background:#FFFFFF;border:1px solid #E8EAE5;border-radius:16px;padding:28px;margin-top:16px">
      <p style="margin:0 0 8px;font-size:17px;font-weight:700;color:#111111">${escapeHtml(title)}</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#70756D">${escapeHtml(intro)}</p>
      ${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowHtml}</table>` : ""}
      ${cta ? `<p style="margin:24px 0 0">${ctaHtml}</p>` : ""}
    </td></tr>
    <tr><td style="padding:16px 0 0;font-size:12px;color:#70756D;text-align:center">
      Mooko · One tap. Everything connected.
    </td></tr>
  </table>
</body>
</html>`
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })

export function billingEmailSubject(e: BillingEmail): string {
  switch (e.kind) {
    case "trial_reminder":
      return `Your Mooko trial ends in ${e.days} day${e.days === 1 ? "" : "s"}`
    case "trial_expired":
      return "Your Mooko trial has ended"
    case "paid_reminder":
      return `Your Mooko subscription renews in ${e.days} day${e.days === 1 ? "" : "s"}`
    case "subscription_expired":
      return "Your Mooko subscription has expired"
    case "payment_submitted":
      return "We received your payment details"
    case "payment_approved":
      return "Your Mooko subscription is active"
    case "payment_rejected":
      return "Update on your Mooko payment"
    case "subscription_activated":
      return "Your Mooko subscription is active"
    case "subscription_renewed":
      return "Your Mooko subscription was renewed"
    case "admin_payment_submitted":
      return `Payment to verify: ${e.name}`
  }
}

export function billingEmailHtml(e: BillingEmail): string {
  const billingHref = `${appUrl}/dashboard/settings/billing`
  switch (e.kind) {
    case "trial_reminder":
      return baseEmail({
        title: `${e.days} day${e.days === 1 ? "" : "s"} left in your free trial`,
        intro: `Your ${e.name} page is live. When the trial ends on ${dateFmt.format(e.endsAt)}, your public page pauses until a subscription is activated. Your data stays safe.`,
        rows: [
          ["Trial ends", dateFmt.format(e.endsAt)],
          ["Status", "Free trial"],
        ],
        cta: { label: "Choose a plan", href: billingHref },
      })
    case "trial_expired":
      return baseEmail({
        title: "Your free trial has ended",
        intro: `Your ${e.name} page is paused — guests scanning your QR code or opening your link see a "temporarily unavailable" message. Everything is preserved; activate a plan and your page is back instantly.`,
        rows: [["Status", "Expired"]],
        cta: { label: "Renew subscription", href: billingHref },
      })
    case "paid_reminder":
      return baseEmail({
        title: `Subscription renews in ${e.days} day${e.days === 1 ? "" : "s"}`,
        intro: `Your ${e.name} subscription ends on ${dateFmt.format(e.endsAt)}. Mooko never charges automatically — submit your renewal payment to keep your page live.`,
        rows: [["Renews on", dateFmt.format(e.endsAt)]],
        cta: { label: "Renew now", href: billingHref },
      })
    case "subscription_expired":
      return baseEmail({
        title: "Your subscription has expired",
        intro: `Your ${e.name} page is paused. Guests see a "temporarily unavailable" message instead of your menu and details. Submit a renewal payment and everything returns instantly.`,
        rows: [["Status", "Expired"]],
        cta: { label: "Renew subscription", href: billingHref },
      })
    case "payment_submitted":
      return baseEmail({
        title: "Payment details received",
        intro: "We're reviewing your payment. Your subscription activates as soon as it's verified — no action needed from you.",
        rows: [
          ["Reference", e.ref],
          ["Amount", e.amount],
          ["Status", "Pending review"],
        ],
      })
    case "payment_approved":
      return baseEmail({
        title: "Payment approved: your page is live",
        intro: `Your payment for ${e.name} was verified and your ${e.plan} subscription is active. Your public page and QR codes are working again.`,
        cta: { label: "View subscription", href: billingHref },
      })
    case "payment_rejected":
      return baseEmail({
        title: "Your payment needs attention",
        intro: `We couldn't verify your payment for ${e.name}. Nothing was charged — your page stays as it was, and you can submit again.`,
        rows: [["Reason", e.reason]],
        cta: { label: "Submit again", href: billingHref },
      })
    case "subscription_activated":
      return baseEmail({
        title: "Your subscription is active",
        intro: `Your ${e.name} page is live on ${e.plan} until ${dateFmt.format(e.until)}.`,
        cta: { label: "View subscription", href: billingHref },
      })
    case "subscription_renewed":
      return baseEmail({
        title: "Your subscription was renewed",
        intro: `Thanks for renewing. Your ${e.name} page stays live on ${e.plan}.`,
        rows: [
          ["Plan", e.plan],
          ["Paid through", dateFmt.format(e.until)],
        ],
        cta: { label: "View subscription", href: billingHref },
      })
    case "admin_payment_submitted":
      return baseEmail({
        title: "New payment to verify",
        intro: `${e.name} submitted a manual payment. Check the proof and reference, then approve or reject.`,
        rows: [
          ["Restaurant", e.name],
          ["Plan", e.plan],
          ["Amount", e.amount],
          ["Reference", e.ref],
        ],
        cta: { label: "Review payment", href: `${appUrl}/super-admin/payments/${encodeURIComponent(e.paymentId)}` },
      })
  }
}
