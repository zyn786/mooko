import QRCode from "qrcode"
import { describe, expect, it } from "vitest"
import { buildCardsPdf, qrModules } from "@/features/onboarding/table-cards-pdf"

const text = (bytes: Uint8Array) => Buffer.from(bytes).toString("latin1")

describe("table cards PDF", () => {
  const qr = (url: string) => qrModules(QRCode.create(url, { errorCorrectionLevel: "M" }).modules)
  const cards = [1, 2, 3].map((n) => ({ label: `Table 0${n}`, qr: qr(`https://mooko.app/b/cafe/code${n}`) }))
  const art = { jpeg: new Uint8Array([0xff, 0xd8, 0x80, 0x00, 0xff, 0xd9]), width: 1240, height: 1748 }
  const pdf = text(buildCardsPdf(art, cards))

  it("has one A6 page per table, sharing one picture", () => {
    expect(pdf.startsWith("%PDF-1.4")).toBe(true)
    expect(pdf.match(/\/Type \/Page /g)).toHaveLength(3)
    expect(pdf).toContain("/Count 3")
    expect(pdf).toContain("/MediaBox [0 0 297.64 419.53]")
    expect(pdf.match(/\/Subtype \/Image/g)).toHaveLength(1)
    for (const c of cards) expect(pdf).toContain(`(${c.label}) Tj`)
  })

  it("keeps the picture's bytes and every object's place right", () => {
    expect(pdf).toContain(text(art.jpeg))
    const start = Number(pdf.match(/startxref\n(\d+)/)![1])
    expect(pdf.slice(start, start + 4)).toBe("xref")
    const offsets = [...pdf.slice(start).matchAll(/^(\d{10}) 00000 n /gm)].map((m) => Number(m[1]))
    offsets.forEach((at, i) => expect(pdf.slice(at).startsWith(`${i + 1} 0 obj`)).toBe(true))
  })

  it("draws each dark square of the code once", () => {
    const one = qr("https://mooko.app/b/cafe/code1")
    const dark = one.flat().filter(Boolean).length
    const page = text(buildCardsPdf(art, [{ label: "Table 01", qr: one }]))
    const size = 204.09 / one.length
    const drawn = [...page.matchAll(/^[\d.]+ [\d.]+ ([\d.]+) [\d.]+ re$/gm)].reduce((n, m) => n + Math.round(Number(m[1]) / size), 0)
    expect(drawn).toBe(dark)
  })

  it("can't be broken by brackets in a label", () => {
    expect(text(buildCardsPdf(art, [{ label: "Table (1)\\", qr: [[true]] }]))).toContain("(Table \\(1\\)\\\\) Tj")
  })
})
