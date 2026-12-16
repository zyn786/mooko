import { createHash, randomBytes } from "node:crypto"

/** httpOnly cookie on a registered counter device: `<device id>.<secret>`. */
export const DEVICE_COOKIE = "mooko_device"
/** 400 days, the longest browsers keep a cookie. */
export const DEVICE_COOKIE_MAX_AGE = 400 * 24 * 60 * 60

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const SECRET_RE = /^[A-Za-z0-9_-]{43}$/

export type DeviceCredential = { deviceId: string; secret: string }

/** 32 random bytes, base64url (43 chars). */
export function newDeviceSecret(): string {
  return randomBytes(32).toString("base64url")
}

/** What the database stores: SHA-256 of the secret, hex. */
export function hashDeviceSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex")
}

export function formatDeviceCookie({ deviceId, secret }: DeviceCredential): string {
  return `${deviceId}.${secret}`
}

export function parseDeviceCookie(value: string | undefined | null): DeviceCredential | null {
  if (!value || value.length > 100) return null
  const dot = value.indexOf(".")
  if (dot < 0) return null
  const deviceId = value.slice(0, dot).toLowerCase()
  const secret = value.slice(dot + 1)
  if (!UUID_RE.test(deviceId) || !SECRET_RE.test(secret)) return null
  return { deviceId, secret }
}
