import { limitReachedMessage } from "@/features/subscriptions/limits"

/**
 * Maps stable error codes raised by Mooko RPCs (P0001 + code in message) and common
 * Postgres errors to user-facing messages. Unknown errors get a generic message;
 * details are logged server-side only.
 */
const MESSAGES: Record<string, string> = {
  not_authorized: "You don't have permission to do that.",
  restaurant_inactive: "This restaurant is suspended or archived.",
  restaurant_not_found: "Restaurant not found.",
  restaurant_archived: "Archived restaurants can't be changed.",
  owner_not_found: "The owner account could not be found.",
  category_not_found: "Choose a valid category.",
  user_not_found: "That person doesn't have a Mooko account yet.",
  already_member: "That person is already on the team.",
  member_not_found: "Team member not found.",
  last_owner: "A restaurant must always keep at least one active owner. Add another owner first.",
  reason_too_long: "Reason is too long.",
  cannot_revoke_self: "You can't remove your own admin access.",
  last_admin: "Mooko must always have at least one platform admin.",
  invalid_timezone: "Choose a valid time zone.",
  featured_limit_reached: "You can feature up to 6 items. Unfeature one first.",
}

type PgLikeError = { code?: string; message?: string; details?: string | null; hint?: string | null } | null | undefined

export function friendlyDbError(error: PgLikeError, context = "db"): string {
  if (!error) return "Something went wrong. Please try again."
  const message = error.message ?? ""
  // Plan limits (DB trigger): detail = kind, hint = limit.
  if (message === "plan_limit_reached") return limitReachedMessage(error.details, error.hint)
  const key = Object.keys(MESSAGES).find((k) => message === k || message.startsWith(`${k}:`))
  if (key) return MESSAGES[key]!

  if (error.code === "23505") {
    if (message.includes("slug")) return "That web address is already taken. Try another."
    return "That already exists."
  }
  if (error.code === "23514") return "Some values are not valid. Check the form and try again."
  if (error.code === "42501") return MESSAGES.not_authorized!

  console.error(`[${context}]`, error.code, message)
  return "Something went wrong. Please try again."
}
