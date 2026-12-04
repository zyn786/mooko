import "server-only"
import { appUrl } from "@/config/env"
import { parseNotificationPrefs } from "@/features/settings/schemas"
import { escapeHtml, sendEmail } from "@/lib/email"
import { createAdminClient } from "@/lib/supabase/admin"

/**
 * Emails active owners/managers about new feedback, honouring the restaurant's
 * notification settings. Guest contact details are NOT included in the email —
 * staff read them in the dashboard. Best effort; never throws.
 */
export async function notifyNewFeedback(restaurantId: string, rating: number, message: string | null) {
  try {
    const admin = createAdminClient()
    if (!admin) return
    const [{ data: settings }, { data: restaurant }, { data: members }] = await Promise.all([
      admin.from("restaurant_settings").select("notification_prefs").eq("restaurant_id", restaurantId).maybeSingle(),
      admin.from("restaurants").select("name").eq("id", restaurantId).single(),
      admin
        .from("restaurant_members")
        .select("profile:profiles!restaurant_members_user_id_fkey(email)")
        .eq("restaurant_id", restaurantId)
        .eq("status", "active")
        .in("role", ["owner", "manager"]),
    ])
    const prefs = parseNotificationPrefs(settings?.notification_prefs)
    if (!prefs.feedbackEmail || (prefs.feedbackLowOnly && rating >= 4)) return

    const recipients = [...new Set((members ?? []).map((m) => m.profile?.email).filter(Boolean) as string[])]
    const name = restaurant?.name ?? "your restaurant"
    const excerpt = message ? (message.length > 240 ? `${message.slice(0, 240)}…` : message) : null
    const link = `${appUrl}/dashboard/feedback`
    const stars = "★".repeat(rating) + "☆".repeat(5 - rating)

    await Promise.all(
      recipients.map((to) =>
        sendEmail({
          to,
          subject: `New ${rating}-star feedback for ${name}`,
          text: [
            `${stars} (${rating}/5) — new private feedback for ${name}.`,
            excerpt ? `\n“${excerpt}”` : "",
            `\nRead and reply: ${link}`,
          ].join("\n"),
          html: `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;color:#111111">
  <p style="font-size:20px;font-weight:800;margin:0 0 20px">mooko</p>
  <p style="font-size:22px;margin:0">${stars}</p>
  <p style="font-size:16px">New private feedback for <strong>${escapeHtml(name)}</strong> (${rating}/5).</p>
  ${excerpt ? `<blockquote style="margin:16px 0;padding:12px 16px;background:#f8f9f6;border-radius:10px">${escapeHtml(excerpt)}</blockquote>` : ""}
  <p style="margin:24px 0"><a href="${link}" style="background:#111111;color:#ffffff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Open feedback</a></p>
  <p style="font-size:13px;color:#70756D">Change these emails in Settings → Notifications.</p>
</div>`,
        }),
      ),
    )
  } catch (error) {
    console.error("[feedback] notify failed", error)
  }
}
