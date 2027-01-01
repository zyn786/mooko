import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import {
  acceptItem,
  countNeedingCheck,
  idsToCheck,
  markExisting,
  mergeDrafts,
  updateItem,
  validateDraft,
} from "@/features/menu-import/draft-ops"
import { prepareFiles, type PhotoSize } from "@/features/menu-import/image-prep"
import { IMPORT_LIMITS, type DraftItem, type DraftMenu } from "@/features/menu-import/schema"
import { ProviderError } from "@/lib/menu-import/errors"
import { extractMenu } from "@/lib/menu-import/service"

const item = (id: string, name: string, price: string, more: Partial<DraftItem> = {}): DraftItem => ({
  id,
  name,
  description: "",
  price,
  variants: [],
  tags: [],
  include: true,
  flags: [],
  note: null,
  ...more,
})
const menu = (...categories: [string, DraftItem[]][]): DraftMenu => ({
  currency: "PKR",
  notes: [],
  categories: categories.map(([name, items], i) => ({ id: `${name}-${i}`, name, items })),
})
const all = (m: DraftMenu) => m.categories.flatMap((c) => c.items)

describe("dishes that are already on the menu", () => {
  const existing = [{ name: "Hot Coffee", items: ["Cappuccino", "Flat White"] }]

  it("unticks a dish the same category already has", () => {
    const m = markExisting(menu(["HOT COFFEE", [item("a", "cappuccino", "650"), item("b", "Mocha", "700")]]), existing)
    expect(all(m)[0]).toMatchObject({ include: false, flags: ["on_menu"] })
    expect(all(m)[1]).toMatchObject({ include: true, flags: [] })
  })

  it("only asks about a dish that is in another category", () => {
    const m = markExisting(menu(["Breakfast", [item("a", "Flat White", "650")]]), existing)
    expect(all(m)[0]).toMatchObject({ include: true, flags: ["on_menu_elsewhere"] })
  })
})

describe("adding more pages to a scan", () => {
  it("joins same-named categories, keeps edits and unticks exact repeats", () => {
    const first = menu(["Tea", [item("a", "Chai", "175")]])
    const next = menu(["TEA", [item("b", "Chai", "175"), item("c", "Kahwa", "120")]], ["Pizza", [item("d", "Fajita", "999")]])
    const m = mergeDrafts(first, next)
    expect(m.categories.map((c) => [c.name, c.items.length])).toEqual([
      ["Tea", 3],
      ["Pizza", 1],
    ])
    expect(all(m).map((i) => i.include)).toEqual([true, false, true, true])
    expect(all(m)[1]!.flags).toContain("duplicate")
  })

  it("keeps a repeat with another price ticked, but asks to check it", () => {
    const m = mergeDrafts(menu(["Tea", [item("a", "Chai", "175")]]), menu(["Tea", [item("b", "Chai", "200")]]))
    expect(all(m)[1]).toMatchObject({ include: true, flags: ["duplicate"] })
  })
})

describe("checking", () => {
  it("counts an item as checked after Looks right, unless its price is missing", () => {
    const m = menu(["Tea", [item("a", "Chai", "175", { flags: ["unclear"], note: "blurry" }), item("b", "Kahwa", "", { flags: ["missing_price", "unclear"] })]])
    expect(countNeedingCheck(m)).toBe(2)
    const accepted = acceptItem(acceptItem(m, "a"), "b")
    expect(all(accepted).map((i) => i.flags)).toEqual([[], ["missing_price"]])
    expect(countNeedingCheck(accepted)).toBe(1)
  })

  it("counts a retyped price as checked", () => {
    const m = menu(["Tea", [item("a", "Chai", "17500", { flags: ["price_outlier"] })]])
    expect(all(updateItem(m, "a", { price: "175" }))[0]!.flags).toEqual([])
    expect(all(updateItem(m, "a", { name: "Karak Chai" }))[0]!.flags).toEqual(["price_outlier"])
  })

  it("lists ticked items that are flagged or would be refused", () => {
    const m = menu(["Tea", [
      item("ok", "Chai", "175"),
      item("flag", "Kahwa", "120", { flags: ["price_outlier"] }),
      item("noname", " ", "120"),
      item("off", "Mint", "", { include: false, flags: ["missing_price"] }),
    ]])
    expect(idsToCheck(m)).toEqual(["flag", "noname"])
  })

  it("refuses two sizes with the same name, like the server", () => {
    const m = menu(["Pizza", [item("a", "Fajita", "", { variants: [{ label: "L", price: "1" }, { label: "l ", price: "2" }] })]])
    expect(validateDraft(m)).toEqual(["Give each size a different name for Fajita."])
  })
})

describe("fitting photos into one upload", () => {
  const file = (size: number, type = "image/jpeg") => new File([new Uint8Array(size)], "p.jpg", { type })

  it("shrinks six detailed photos further instead of refusing them", async () => {
    // A photo whose size follows the settings, as JPEG does: 1 MB at the best one.
    const encode = vi.fn(async (_f: File, s: PhotoSize) => file(Math.round(1_000_000 * (s.edge / 2000) ** 2 * (s.quality / 0.85))))
    const out = await prepareFiles(Array.from({ length: 6 }, () => file(5_000_000)), encode)
    expect(out).toHaveLength(6)
    expect(out.reduce((n, f) => n + f.size, 0)).toBeLessThanOrEqual(IMPORT_LIMITS.maxTotalBytes)
  })

  it("keeps the best quality when it already fits", async () => {
    const encode = vi.fn(async () => file(500_000))
    await prepareFiles([file(5_000_000)], encode)
    expect(encode).toHaveBeenCalledTimes(1)
  })

  it("says so when nothing makes them fit", async () => {
    await expect(prepareFiles([file(3_000_000, "application/pdf"), file(3_000_000, "application/pdf")], async (f) => f)).rejects.toThrow(
      "too large together",
    )
  })
})

describe("pages that fail", () => {
  it("names the failed files and remembers which file each dish came from", async () => {
    const photo = { name: "a.jpg", mediaType: "image/jpeg" as const, data: new Uint8Array(4) }
    const answer = (name: string) => ({
      is_menu: true,
      currency: null,
      notes: [],
      categories: [{ name, items: [{ name: `${name} dish`, description: null, price: "100", sizes: [], tags: [], uncertain: false, uncertain_reason: null }] }],
    })
    const read = vi
      .fn()
      .mockResolvedValueOnce(answer("Tea"))
      .mockRejectedValueOnce(new ProviderError("busy"))
      .mockResolvedValueOnce(answer("Pizza"))
    const out = await extractMenu([photo, photo, photo], read, new AbortController().signal)
    expect(out.failed).toEqual([{ file: 1, reason: "unreadable" }])
    expect(all(out.menu).map((i) => i.page)).toEqual([0, 2])
  })
})
