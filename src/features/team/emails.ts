import "server-only"
import { appUrl } from "@/config/env"
import { escapeHtml, type EmailMessage } from "@/lib/email"

export function inviteEmail(params: {
  to: string
  restaurantName: string
  role: string
  invitedBy: string | null
}): EmailMessage {
  const loginUrl = `${appUrl}/login`
  const restaurant = escapeHtml(params.restaurantName)
  const role = escapeHtml(params.role)
  const inviter = params.invitedBy ? escapeHtml(params.invitedBy) : "The Mooko team"

  return {
    to: params.to,
    subject: `You've been invited to ${params.restaurantName} on Mooko`,
    text: [
      `${params.invitedBy ?? "The Mooko team"} invited you to manage ${params.restaurantName} on Mooko as ${params.role}.`,
      "",
      `Sign in with this email address to accept: ${loginUrl}`,
      "",
      "You'll receive a one-time code by email — no password needed. The invitation expires in 14 days.",
    ].join("\n"),
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;color:#111111">
  <p style="font-size:20px;font-weight:800;margin:0 0 24px">mooko</p>
  <p style="font-size:16px;line-height:1.5">${inviter} invited you to manage <strong>${restaurant}</strong> on Mooko as <strong>${role}</strong>.</p>
  <p style="margin:28px 0"><a href="${loginUrl}" style="background:#111111;color:#ffffff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Sign in to accept</a></p>
  <p style="font-size:14px;color:#70756D;line-height:1.5">Sign in with this email address. You'll receive a one-time code — no password needed. This invitation expires in 14 days.</p>
</div>`,
  }
}
