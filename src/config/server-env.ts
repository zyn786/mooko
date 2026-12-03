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

/** Returns a server secret or null when it is not configured. */
export function optionalServerEnv(name: ServerSecret): string | null {
  const value = process.env[name]
  return value && value.trim().length > 0 ? value : null
}

/** Returns a server secret or throws. Never call from client code. */
export function requireServerEnv(name: ServerSecret): string {
  const value = optionalServerEnv(name)
  if (!value) {
    throw new Error(`Missing required server environment variable: ${name}`)
  }
  return value
}

export const isProduction = process.env.NODE_ENV === "production"
