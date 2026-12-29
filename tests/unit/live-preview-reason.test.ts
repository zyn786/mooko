import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/qr", () => ({ qrSvgDataUrl: async () => "" }))
vi.mock("@/config/env", () => ({ appUrl: "https://example.test" }))

const { notLiveReason } = await import("@/components/dashboard/live-preview")

describe("notLiveReason", () => {
  it("names suspension before anything else", () => {
    expect(notLiveReason("suspended", false, false)).toMatch(/suspended/)
  })

  it("names archiving", () => {
    expect(notLiveReason("archived", true, true)).toMatch(/archived/)
  })

  it("asks an active, unpublished restaurant to switch Publish on", () => {
    expect(notLiveReason("active", false, true)).toMatch(/Publish on/)
  })

  it("names an ended plan for an active, published restaurant", () => {
    expect(notLiveReason("active", true, false)).toMatch(/plan has ended/)
  })

  it("falls back to the approval message for a pending restaurant", () => {
    expect(notLiveReason("pending", false, true)).toMatch(/approves your restaurant/)
  })
})
