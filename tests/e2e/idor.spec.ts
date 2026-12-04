import { expect, test, type Page } from "@playwright/test"
import { adminClient, AUTH_FILES, E2E } from "./support/fixtures"

/**
 * IDOR sweep over every API route that takes an id (path or body), using REAL ids from
 * E2E Café. Each role that must not reach the resource gets a refusal; the owner is the
 * positive control. Database-level isolation for every tenant table is covered separately
 * by supabase/tests/rls_tenant_matrix.sql.
 */

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key")

let cafeId = ""
let accessPointId = ""

test.beforeAll(async () => {
  const admin = adminClient()
  const { data: cafe } = await admin.from("restaurants").select("id").eq("slug", E2E.restaurantSlug).single()
  cafeId = cafe!.id
  const { data: ap } = await admin.from("access_points").select("id").eq("restaurant_id", cafeId).limit(1).single()
  accessPointId = ap!.id
})

/** Same-origin POST from inside the app, like the real upload button. */
async function signUpload(page: Page, restaurantId: string) {
  await page.goto("/login")
  return page.evaluate(async (id) => {
    const res = await fetch("/api/uploads/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantId: id, kind: "menu" }),
    })
    return res.status
  }, restaurantId)
}

test.describe("signed out", () => {
  test("QR download, upload signing and admin proofs refuse anonymous callers", async ({ page, request }) => {
    expect((await request.get(`/api/qr/${accessPointId}`)).status()).toBe(401)
    expect(await signUpload(page, cafeId)).toBe(401)
    const proof = await request.get(`/api/admin/payments/${accessPointId}/proof`, { maxRedirects: 0 })
    expect(proof.status()).toBe(403)
  })
})

test.describe("owner of another restaurant", () => {
  test.use({ storageState: AUTH_FILES.outsider })

  test("cannot download E2E Café's QR code or sign uploads into its folder", async ({ page }) => {
    const qr = await page.request.get(`/api/qr/${accessPointId}`)
    // 404, not 403: the code's existence isn't confirmed to other tenants.
    expect(qr.status()).toBe(404)
    expect(await signUpload(page, cafeId)).toBe(403)
  })
})

test.describe("staff of the same restaurant", () => {
  test.use({ storageState: AUTH_FILES.staff })

  test("cannot download QR codes or upload images (owner/manager only)", async ({ page }) => {
    expect((await page.request.get(`/api/qr/${accessPointId}`)).status()).toBe(404)
    expect(await signUpload(page, cafeId)).toBe(403)
  })
})

test.describe("restaurant owner", () => {
  test.use({ storageState: AUTH_FILES.owner })

  test("is not a Super Admin: payment proofs are refused", async ({ page }) => {
    const proof = await page.request.get(`/api/admin/payments/${accessPointId}/proof`, { maxRedirects: 0 })
    expect(proof.status()).toBe(403)
  })

  test("positive control: can download their own QR code", async ({ page }) => {
    const qr = await page.request.get(`/api/qr/${accessPointId}?format=svg`)
    expect(qr.status()).toBe(200)
    expect(qr.headers()["content-type"]).toContain("image/svg+xml")
    expect(qr.headers()["cache-control"]).toContain("no-store")
  })
})

test("health check reports app and database", async ({ request }) => {
  const res = await request.get("/api/health")
  expect(res.status()).toBe(200)
  expect(res.headers()["cache-control"]).toContain("no-store")
  const body = await res.json()
  expect(body).toMatchObject({ status: "ok", database: "ok" })
  // No secrets or tenant data in the payload.
  expect(Object.keys(body).sort()).toEqual(["database", "latencyMs", "status", "time", "version"])
})
