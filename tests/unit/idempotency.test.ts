import { describe, expect, it } from "vitest"
import { alreadyCreated, idFor, isRepeatInsert, requestIdSchema } from "@/lib/idempotency"

const ID = "6f1c2b9e-1d2a-4c3b-9f8e-7a6b5c4d3e2f"

describe("idempotent creates", () => {
  it("accepts a uuid or nothing as the request id", () => {
    expect(requestIdSchema.safeParse(ID).success).toBe(true)
    expect(requestIdSchema.safeParse(undefined).success).toBe(true)
    expect(requestIdSchema.safeParse("not-a-uuid").success).toBe(false)
    expect(requestIdSchema.safeParse("1; drop table").success).toBe(false)
  })

  it("uses the request id as the row id only when given", () => {
    expect(idFor(ID)).toEqual({ id: ID })
    expect(idFor(undefined)).toEqual({})
  })

  it("treats only a primary-key clash on the same table as a repeat", () => {
    const pk = { code: "23505", message: 'duplicate key value violates unique constraint "menu_items_pkey"' }
    expect(isRepeatInsert(pk, "menu_items")).toBe(true)
    expect(isRepeatInsert(pk, "menu_categories")).toBe(false)
    // Another unique constraint (e.g. a taken slug) is a real error, not a repeat.
    expect(isRepeatInsert({ code: "23505", message: 'violates unique constraint "restaurants_slug_key"' }, "restaurants")).toBe(
      false,
    )
    expect(isRepeatInsert({ code: "23503", message: '"menu_items_pkey"' }, "menu_items")).toBe(false)
    expect(isRepeatInsert(null, "menu_items")).toBe(false)
  })

  it("looks the row up only when a request id is given", async () => {
    let queried = false
    const client = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => {
              queried = true
              return { data: { id: ID } }
            },
          }),
        }),
      }),
    }
    expect(await alreadyCreated(client, "menu_items", undefined)).toBe(false)
    expect(queried).toBe(false)
    expect(await alreadyCreated(client, "menu_items", ID)).toBe(true)
  })
})
