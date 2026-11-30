import "server-only"
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"
import { optionalServerEnv } from "@/config/server-env"

/**
 * AES-256-GCM for small secrets stored in the database (e.g. Wi-Fi passwords).
 * Format: "v1:" + base64url(iv[12] | tag[16] | ciphertext). The key lives only in
 * the app server env (APP_ENCRYPTION_KEY, 32 random bytes, base64).
 */
const VERSION = "v1"

/** Accepts a 32-byte key as 64 hex chars (`openssl rand -hex 32`) or base64. */
export function parseEncryptionKey(raw: string): Buffer {
  const value = raw.trim()
  const buf = /^[0-9a-fA-F]{64}$/.test(value) ? Buffer.from(value, "hex") : Buffer.from(value, "base64")
  if (buf.length !== 32) {
    throw new Error("APP_ENCRYPTION_KEY must be 32 bytes: 64 hex characters or base64")
  }
  return buf
}

function key(): Buffer {
  const raw = optionalServerEnv("APP_ENCRYPTION_KEY")
  if (!raw) throw new Error("APP_ENCRYPTION_KEY is not configured")
  return parseEncryptionKey(raw)
}

export function encryptSecret(plaintext: string, aad = ""): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key(), iv)
  if (aad) cipher.setAAD(Buffer.from(aad, "utf8"))
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${VERSION}:${Buffer.concat([iv, tag, ciphertext]).toString("base64url")}`
}

/** `aad` binds the ciphertext to its row (e.g. restaurant id) so it can't be swapped. */
export function decryptSecret(payload: string, aad = ""): string {
  const [version, body] = payload.split(":")
  if (version !== VERSION || !body) throw new Error("Unsupported ciphertext format")
  const data = Buffer.from(body, "base64url")
  if (data.length < 29) throw new Error("Ciphertext too short")
  const decipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12))
  if (aad) decipher.setAAD(Buffer.from(aad, "utf8"))
  decipher.setAuthTag(data.subarray(12, 28))
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8")
}
