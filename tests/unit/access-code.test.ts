import { describe, expect, it } from "vitest"
import { CODE_ALPHABET, generateCode, isValidCode } from "@/features/access-points/code"

describe("access point codes", () => {
  it("generates valid, unambiguous codes", () => {
    for (let i = 0; i < 500; i++) {
      const code = generateCode()
      expect(isValidCode(code)).toBe(true)
      expect(code).not.toMatch(/[ilo01]/)
    }
  })

  it("matches the database pattern alphabet exactly", () => {
    // DB: ^[a-hj-km-np-z2-9]{10}$
    const db = /^[a-hj-km-np-z2-9]$/
    for (const ch of "abcdefghijklmnopqrstuvwxyz0123456789") {
      expect(CODE_ALPHABET.includes(ch)).toBe(db.test(ch))
    }
  })

  it("is not trivially repetitive", () => {
    const codes = new Set(Array.from({ length: 1000 }, generateCode))
    expect(codes.size).toBe(1000)
  })

  it.each(["", "abc", "ABCDEFGHJK", "abcdefghj1", "abcdefghjkm", "../../etc"])("rejects %j", (c) => {
    expect(isValidCode(c)).toBe(false)
  })
})
