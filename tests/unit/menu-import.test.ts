import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import {
  countIncluded,
  hasValidPrice,
  setCategoryIncluded,
  toApplyInput,
  updateItem,
  validateDraft,
} from "@/features/menu-import/draft-ops"
import type { DraftMenu } from "@/features/menu-import/schema"
import { ImportError, ProviderError } from "@/lib/menu-import/errors"
import { readUploads } from "@/lib/menu-import/files"
import { buildDraft, coerceExtraction, mapCurrency, smartCase, toMinor } from "@/lib/menu-import/normalize"
import { createClaudeReader } from "@/lib/menu-import/provider"
import { extractMenu } from "@/lib/menu-import/service"

let n = 0
const ids = () => `id-${++n}`

const page = (categories: unknown[], extra: Record<string, unknown> = {}) => ({
  is_menu: true,
  currency: "Rs.",
  notes: [],
  categories,
  ...extra,
})
const item = (name: string, price: string | null, more: Record<string, unknown> = {}) => ({
  name,
  description: null,
  price,
  sizes: [],
  tags: [],
  uncertain: false,
  uncertain_reason: null,
  ...more,
})

describe("normalize", () => {
  it("parses printed prices into minor units without floats", () => {
    expect(toMinor("Rs. 1,250/-")).toBe(125000)
    expect(toMinor("650.50")).toBe(65050)
    expect(toMinor("0")).toBeNull()
    expect(toMinor("abc")).toBeNull()
    expect(toMinor(null)).toBeNull()
  })

  it("fixes all-caps names but keeps mixed case and acronyms", () => {
    expect(smartCase("CHICKEN TIKKA PIZZA")).toBe("Chicken Tikka Pizza")
    expect(smartCase("BBQ PLATTER")).toBe("BBQ Platter")
    expect(smartCase("Doodh Patti")).toBe("Doodh Patti")
  })

  it("maps currency marks", () => {
    expect(mapCurrency("Rs")).toBe("PKR")
    expect(mapCurrency("$")).toBe("USD")
    expect(mapCurrency("pkr")).toBe("PKR")
    expect(mapCurrency("rupees")).toBeNull()
  })

  it("drops malformed rows and keeps only Mooko tags", () => {
    const p = coerceExtraction(
      page([
        { name: "Tea", items: [item("Chai", "150", { tags: ["veg", "gluten_free", "spicy"] }), { nope: 1 }, item("", "100")] },
        { name: "Empty", items: [] },
        "junk",
      ]),
    )
    expect(p.isMenu).toBe(true)
    expect(p.currency).toBe("PKR")
    expect(p.categories).toHaveLength(1)
    expect(p.categories[0]!.items).toEqual([expect.objectContaining({ name: "Chai", priceMinor: 15000, tags: ["veg", "spicy"] })])
  })

  it("treats is_menu false or nothing found as not a menu", () => {
    expect(coerceExtraction(page([], { is_menu: false })).isMenu).toBe(false)
    expect(coerceExtraction("nonsense").isMenu).toBe(false)
  })

  it("keeps at most 6 sizes and flags the rest", () => {
    const sizes = Array.from({ length: 8 }, (_, i) => ({ label: `S${i}`, price: String(100 + i) }))
    const p = coerceExtraction(page([{ name: "Pizza", items: [item("Fajita", null, { sizes })] }]))
    const { menu } = buildDraft([p], ids)
    const it0 = menu.categories[0]!.items[0]!
    expect(it0.variants).toHaveLength(6)
    expect(it0.flags).toContain("sizes_trimmed")
  })

  it("merges same-named categories across pages and flags what to check", () => {
    const p1 = coerceExtraction(page([{ name: "Tea", items: [item("Chai", "150"), item("Green Tea", null)] }]))
    const p2 = coerceExtraction(
      page([
        {
          name: "TEA",
          items: [
            item("Chai", "150"),
            item("Kahwa", "120", { uncertain: true, uncertain_reason: "blurry" }),
            item("Lemon", "130"),
            item("Mint", "14000"),
          ],
        },
      ]),
    )
    const { menu } = buildDraft([p1, p2], ids)
    expect(menu.categories).toHaveLength(1)
    const items = menu.categories[0]!.items
    expect(items.map((i) => i.name)).toEqual(["Chai", "Green Tea", "Chai", "Kahwa", "Lemon", "Mint"])
    expect(items[1]!.flags).toContain("missing_price")
    // An exact repeat (same page photographed twice) starts unticked.
    expect(items[0]!.flags).toContain("duplicate")
    expect(items[2]!.include).toBe(false)
    expect(items[3]!).toMatchObject({ flags: ["unclear"], note: "blurry" })
    expect(items[5]!.flags).toContain("price_outlier")
    expect(items[0]!.price).toBe("150")
  })

  it("turns a single size into a plain price", () => {
    const p = coerceExtraction(page([{ name: "X", items: [item("Fries", null, { sizes: [{ label: "Regular", price: "300" }] })] }]))
    const it0 = buildDraft([p], ids).menu.categories[0]!.items[0]!
    expect(it0).toMatchObject({ price: "300", variants: [], flags: [] })
  })
})

const draft = (): DraftMenu => ({
  currency: "PKR",
  notes: [],
  categories: [
    {
      id: "c1",
      name: "Tea",
      items: [
        { id: "i1", name: "Chai", description: "", price: "150", variants: [], tags: [], include: true, flags: [], note: null },
        { id: "i2", name: "Kahwa", description: "", price: "", variants: [], tags: [], include: true, flags: ["missing_price"], note: null },
      ],
    },
    {
      id: "c2",
      name: "Pizza",
      items: [
        {
          id: "i3",
          name: "Fajita",
          description: " spicy ",
          price: "",
          variants: [
            { label: "S", price: "999" },
            { label: "L", price: "1899" },
          ],
          tags: ["spicy"],
          include: true,
          flags: [],
          note: null,
        },
      ],
    },
  ],
})

describe("draft ops", () => {
  it("validates prices and sizes like the server", () => {
    expect(validateDraft(draft())).toEqual(["Enter a price like 650 or 650.50 for Kahwa."])
    const fixed = updateItem(draft(), "i2", { price: "120" })
    expect(fixed.categories[0]!.items[1]!.flags).toEqual([])
    expect(validateDraft(fixed)).toEqual([])
    expect(hasValidPrice({ price: "", variants: [{ label: "S", price: "1" }] })).toBe(false)
    expect(validateDraft(updateItem(fixed, "i1", { name: " " }))).toEqual(["Give every item a name (in Tea)."])
  })

  it("only sends ticked items, trimmed, and drops empty categories", () => {
    let m = updateItem(draft(), "i2", { include: false })
    m = setCategoryIncluded(m, "c2", false)
    expect(countIncluded(m)).toBe(1)
    expect(toApplyInput("r1", m)).toEqual({
      restaurantId: "r1",
      categories: [{ name: "Tea", items: [{ name: "Chai", description: "", price: "150", variants: [], tags: [] }] }],
    })
    const sizes = toApplyInput("r1", setCategoryIncluded(draft(), "c2", true)).categories[1]!.items[0]!
    expect(sizes).toMatchObject({ price: "", description: "spicy", variants: [{ label: "S", price: "999" }, { label: "L", price: "1899" }] })
  })
})

const jpeg = (size = 32) => {
  const b = new Uint8Array(size)
  b.set([0xff, 0xd8, 0xff, 0xe0])
  return b
}

describe("file checks", () => {
  it("accepts real images and PDFs by their bytes", async () => {
    const pdf = new TextEncoder().encode("%PDF-1.7 hello world")
    const out = await readUploads([new File([jpeg()], "a.png", { type: "image/png" }), new File([pdf], "m.pdf")])
    expect(out.map((f) => f.mediaType)).toEqual(["image/jpeg", "application/pdf"])
  })

  it("refuses other files, too many and too large", async () => {
    await expect(readUploads([new File([new TextEncoder().encode("<svg>hello there</svg>")], "x.jpg")])).rejects.toMatchObject({
      code: "unsupported_file",
    })
    await expect(readUploads([])).rejects.toMatchObject({ code: "bad_request" })
    await expect(readUploads(Array.from({ length: 7 }, () => new File([jpeg()], "a.jpg")))).rejects.toMatchObject({
      code: "bad_request",
    })
    await expect(readUploads([new File([jpeg(4_100_000)], "big.jpg")])).rejects.toMatchObject({ code: "too_large" })
  })
})

describe("extractMenu", () => {
  const file = { name: "a.jpg", mediaType: "image/jpeg" as const, data: jpeg() }
  const signal = new AbortController().signal

  it("skips a failed page with a warning", async () => {
    const read = vi
      .fn()
      .mockResolvedValueOnce(page([{ name: "Tea", items: [item("Chai", "150")] }]))
      .mockRejectedValueOnce(new ProviderError("busy"))
    const out = await extractMenu([file, file], read, signal, ids)
    expect(out.stats).toEqual({ pages: 2, failedPages: 1, categories: 1, items: 1 })
    expect(out.warnings).toEqual(["File 2 couldn't be read and was skipped."])
  })

  it("fails with the provider's message when nothing could be read", async () => {
    const read = vi.fn().mockRejectedValue(new ProviderError("The menu reader is busy right now."))
    await expect(extractMenu([file], read, signal)).rejects.toMatchObject({
      code: "provider_failed",
      message: "The menu reader is busy right now.",
    })
  })

  it("says so when the file isn't a menu", async () => {
    const read = vi.fn().mockResolvedValue(page([], { is_menu: false }))
    const error = await extractMenu([file], read, signal).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ImportError)
    expect((error as ImportError).code).toBe("not_a_menu")
  })
})

describe("Claude reader", () => {
  function fakeClient(message: Record<string, unknown>) {
    const stream = vi.fn().mockReturnValue({ finalMessage: () => Promise.resolve(message) })
    return { client: { beta: { messages: { stream } } } as never, stream }
  }

  it("sends the image with structured output, low effort and fallbacks, and parses the JSON", async () => {
    const answer = page([{ name: "Tea", items: [item("Chai", "150")] }])
    const { client, stream } = fakeClient({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(answer) }] })
    const read = createClaudeReader({ apiKey: "k", client })
    await expect(read({ mediaType: "image/png", data: jpeg() }, new AbortController().signal)).resolves.toEqual(answer)
    const [params] = stream.mock.calls[0]!
    expect(params).toMatchObject({
      model: "claude-opus-5-5",
      output_config: { effort: "low", format: { type: "json_schema" } },
      fallbacks: "default",
      betas: ["server-side-fallback-2026-07-01"],
    })
    expect(params.tool_choice).toBeUndefined()
    expect(params.messages[0].content[0]).toMatchObject({ type: "image", source: { type: "base64", media_type: "image/png" } })
  })

  it("uses a document block for PDFs and honours the model setting", async () => {
    const { client, stream } = fakeClient({ stop_reason: "end_turn", content: [{ type: "text", text: "{}" }] })
    await createClaudeReader({ apiKey: "k", client, model: "claude-sonnet-5-5" })(
      { mediaType: "application/pdf", data: jpeg() },
      new AbortController().signal,
    )
    const [params] = stream.mock.calls[0]!
    expect(params.model).toBe("claude-sonnet-5-5")
    expect(params.messages[0].content[0]).toMatchObject({ type: "document", source: { media_type: "application/pdf" } })
  })

  it("turns refusals, cut-off answers and bad JSON into readable errors", async () => {
    const signal = new AbortController().signal
    const run = (m: Record<string, unknown>) =>
      createClaudeReader({ apiKey: "k", client: fakeClient(m).client })({ mediaType: "image/jpeg", data: jpeg() }, signal)
    await expect(run({ stop_reason: "refusal", content: [] })).rejects.toBeInstanceOf(ProviderError)
    await expect(run({ stop_reason: "max_tokens", content: [] })).rejects.toThrow(/two halves/)
    await expect(run({ stop_reason: "end_turn", content: [{ type: "text", text: "{oops" }] })).rejects.toThrow(/unreadable/)
  })
})
