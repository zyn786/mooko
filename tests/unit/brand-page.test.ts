import { describe, expect, it } from "vitest"
import { brandLinkSchema, brandPageSchema } from "@/features/brand-page/schemas"

const link = (href: string) => brandLinkSchema.safeParse({ label: "Pricing", hint: "", href, icon: "receipt" }).success

describe("brand page links", () => {
  it("accepts same-site paths and safe external links", () => {
    for (const href of [
      "/pricing",
      "/#how-it-works",
      "https://instagram.com/mooko",
      "mailto:hi@mooko.app",
      "tel:+923001234567",
    ]) {
      expect(link(href), href).toBe(true)
    }
  })
  it("rejects scripts, protocol-relative and plain-http links", () => {
    for (const href of ["javascript:alert(1)", "//evil.example", "http://example.com", "data:text/html,x", "pricing", ""]) {
      expect(link(href), href).toBe(false)
    }
  })
  it("rejects unknown icons", () => {
    expect(brandLinkSchema.safeParse({ label: "Hi", hint: "", href: "/", icon: "skull" }).success).toBe(false)
  })
})

describe("brand page", () => {
  const base = {
    subtitle: "",
    intro: "",
    ctaLabel: "Start",
    ctaNote: "",
    showWhatsapp: true,
    showEmail: false,
    links: [],
    featuresTitle: "",
    features: [],
    founder: { name: "", role: "", bio: "", photoUrl: null, linkUrl: "" },
  }
  it("caps links at 8 and features at 6", () => {
    const l = { label: "Go", hint: "", href: "/", icon: "info" }
    const f = { title: "Menu", body: "", icon: "menu" }
    expect(brandPageSchema.safeParse({ ...base, links: Array(8).fill(l) }).success).toBe(true)
    expect(brandPageSchema.safeParse({ ...base, links: Array(9).fill(l) }).success).toBe(false)
    expect(brandPageSchema.safeParse({ ...base, features: Array(7).fill(f) }).success).toBe(false)
  })
  it("founder link must be https", () => {
    const f = (linkUrl: string) => brandPageSchema.safeParse({ ...base, founder: { ...base.founder, linkUrl } }).success
    expect(f("")).toBe(true)
    expect(f("https://www.instagram.com/x")).toBe(true)
    expect(f("javascript:alert(1)")).toBe(false)
    expect(f("http://example.com")).toBe(false)
  })
  it("requires button text", () => {
    expect(brandPageSchema.safeParse({ ...base, ctaLabel: " " }).success).toBe(false)
  })
})
