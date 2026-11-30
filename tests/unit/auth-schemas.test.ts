import { describe, expect, it } from "vitest"
import { otpCodeSchema, requestCodeSchema } from "@/features/auth/schemas"

describe("requestCodeSchema", () => {
  it("normalises email case and whitespace", () => {
    const result = requestCodeSchema.parse({ email: "  Owner@Cafe.PK " })
    expect(result.email).toBe("owner@cafe.pk")
  })

  it.each(["", "not-an-email", "a@", "@b.com", `${"a".repeat(250)}@x.com`])(
    "rejects %j",
    (email) => expect(requestCodeSchema.safeParse({ email }).success).toBe(false),
  )
})

describe("otpCodeSchema", () => {
  it.each(["123456", "12345678", " 654321 "])("accepts %j", (code) => {
    expect(otpCodeSchema.safeParse(code).success).toBe(true)
  })
  it.each(["", "12345", "12345a", "12 3456", "12345678901"])("rejects %j", (code) => {
    expect(otpCodeSchema.safeParse(code).success).toBe(false)
  })
})
