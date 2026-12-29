import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const { bearerMatches } = await import("@/lib/security/secret")

describe("bearerMatches", () => {
  it("accepts the exact bearer header", () => {
    expect(bearerMatches("Bearer s3cret-value", "s3cret-value")).toBe(true)
  })

  it.each([
    ["missing header", null],
    ["empty header", ""],
    ["bare secret without scheme", "s3cret-value"],
    ["wrong secret", "Bearer s3cret-valuX"],
    ["longer secret", "Bearer s3cret-value-extra"],
    ["lowercase scheme", "bearer s3cret-value"],
  ])("rejects %s", (_name, header) => {
    expect(bearerMatches(header, "s3cret-value")).toBe(false)
  })
})
