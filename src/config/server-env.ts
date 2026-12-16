import "server-only"

type ServerSecret =
  | "SUPABASE_SERVICE_ROLE_KEY"
  | "APP_ENCRYPTION_KEY"
  | "RESEND_API_KEY"
  | "CLOUDINARY_CLOUD_NAME"
  | "CLOUDINARY_API_KEY"
  | "CLOUDINARY_API_SECRET"
  | "TURNSTILE_SECRET_KEY"
  | "CRON_SECRET"
  | "STAFF_PIN_PEPPER"
  | "WHATSAPP_APP_SECRET"
  | "WHATSAPP_VERIFY_TOKEN"
  | "WHATSAPP_PHONE_NUMBER_ID"
  | "WHATSAPP_BUSINESS_NUMBER"
  | "ANTHROPIC_API_KEY"
  | "MENU_IMPORT_MODEL"
  | "MENU_IMPORT_DAILY_LIMIT"
  | "VAPID_PUBLIC_KEY"
  | "VAPID_PRIVATE_KEY"
  | "VAPID_SUBJECT"

/** Returns a server secret or null when it is not configured. */
export function optionalServerEnv(name: ServerSecret): string | null {
  const value = process.env[name]
  return value && value.trim().length > 0 ? value : null
}

export const isProduction = process.env.NODE_ENV === "production"
