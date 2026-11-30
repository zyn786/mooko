import { randomBytes } from "node:crypto"
import { beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

beforeAll(() => {
  process.env.APP_ENCRYPTION_KEY = randomBytes(32).toString("base64")
})

describe("encryptSecret / decryptSecret", async () => {
  const { decryptSecret, encryptSecret } = await import("@/lib/crypto")

  it("round-trips and matches the DB format check", () => {
    const ct = encryptSecret("p@ss wörd 🔐", "restaurant-1")
    expect(ct).toMatch(/^v1:[A-Za-z0-9_-]+$/)
    expect(decryptSecret(ct, "restaurant-1")).toBe("p@ss wörd 🔐")
  })

  it("uses a fresh IV each time", () => {
    expect(encryptSecret("same", "r")).not.toBe(encryptSecret("same", "r"))
  })

  it("rejects ciphertext moved to another row (AAD mismatch)", () => {
    const ct = encryptSecret("secret", "restaurant-1")
    expect(() => decryptSecret(ct, "restaurant-2")).toThrow()
  })

  it("rejects tampered ciphertext", () => {
    const ct = encryptSecret("secret", "r")
    const body = Buffer.from(ct.slice(3), "base64url")
    body[body.length - 1] = body[body.length - 1]! ^ 0xff
    expect(() => decryptSecret(`v1:${body.toString("base64url")}`, "r")).toThrow()
  })

  it("accepts hex and base64 keys, rejects wrong sizes", async () => {
    const { parseEncryptionKey } = await import("@/lib/crypto")
    const bytes = randomBytes(32)
    expect(parseEncryptionKey(bytes.toString("hex")).equals(bytes)).toBe(true)
    expect(parseEncryptionKey(bytes.toString("base64")).equals(bytes)).toBe(true)
    expect(() => parseEncryptionKey(randomBytes(16).toString("hex"))).toThrow()
    expect(() => parseEncryptionKey("short")).toThrow()
  })

  it("rejects unknown versions", () => {
    expect(() => decryptSecret("v9:abc", "r")).toThrow()
  })
})
