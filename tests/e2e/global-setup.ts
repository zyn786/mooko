import { ADMIN_EMAIL, adminClient, E2E, ensureUser, STATUS_RESTAURANT_SLUG } from "./support/fixtures"

/**
 * Seeds two restaurants on staging:
 *  - e2e-cafe:       owner = e2e-owner (active), manager = e2e-manager (active)
 *  - e2e-other-cafe: owner = e2e-outsider (active)   ← used for isolation checks
 * Idempotent. Runs with the service role (fixtures only, never app code paths).
 */
export default async function globalSetup() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn("[e2e] SUPABASE_SERVICE_ROLE_KEY not set — authenticated tests will be skipped")
    return
  }
  const admin = adminClient()
  const ownerId = await ensureUser(E2E.ownerEmail, "E2E Owner")
  const managerId = await ensureUser(E2E.managerEmail, "E2E Manager")
  const outsiderId = await ensureUser(E2E.outsiderEmail, "E2E Outsider")

  const cafeId = await ensureRestaurant(E2E.restaurantSlug, "E2E Café")
  const otherId = await ensureRestaurant(E2E.otherRestaurantSlug, "E2E Other Café")

  await ensureMember(cafeId, ownerId, "owner")
  await ensureMember(cafeId, managerId, "manager")
  await ensureMember(otherId, outsiderId, "owner")

  // Super Admin fixture: role + fresh MFA enrolment each run (old factors removed).
  const adminId = await ensureUser(ADMIN_EMAIL, "E2E Admin")
  const { data: role } = await admin
    .from("user_roles")
    .select("id")
    .eq("user_id", adminId)
    .eq("role", "super_admin")
    .is("revoked_at", null)
    .maybeSingle()
  if (!role) await admin.from("user_roles").insert({ user_id: adminId, role: "super_admin" })
  const { data: factors } = await admin.auth.admin.mfa.listFactors({ userId: adminId })
  for (const f of factors?.factors ?? []) await admin.auth.admin.mfa.deleteFactor({ id: f.id, userId: adminId })

  // Restaurant used by the suspend/reactivate test; reset to live each run.
  const statusId = await ensureRestaurant(STATUS_RESTAURANT_SLUG, "E2E Status Café")
  await admin.from("restaurants").update({ status: "active", is_published: true }).eq("id", statusId)

  // Leftovers from earlier admin runs.
  await admin.from("restaurant_subscriptions").delete().eq("restaurant_id", cafeId)
  await admin.from("business_categories").delete().like("slug", "e2e-cat-%")
  await admin.from("plans").delete().like("slug", "e2e-plan-%")
  const extraAdminId = await ensureUser("e2e-admin2@test.mooko.app", "E2E Admin Two")
  await admin.from("user_roles").delete().eq("user_id", extraAdminId)

  // Remove test QR codes and menu categories left behind by earlier runs.
  await admin.from("access_points").delete().eq("restaurant_id", cafeId).like("label", "E2E QR %")
  await admin.from("menu_categories").delete().eq("restaurant_id", cafeId).like("name", "E2E Drinks %")

  // e2e-cafe is public; e2e-other-cafe stays unpublished (negative checks).
  await admin.from("feedback").delete().eq("restaurant_id", cafeId).like("message", "E2E feedback %")
  await admin
    .from("restaurants")
    .update({
      is_published: true,
      status: "active",
      section_visibility: {},
      google_review_url: "https://g.page/r/e2e-test/review",
    })
    .eq("id", cafeId)
  await admin.from("restaurants").update({ is_published: false }).eq("id", otherId)

  async function ensureRestaurant(slug: string, name: string) {
    const { data } = await admin.from("restaurants").select("id").eq("slug", slug).maybeSingle()
    if (data) return data.id as string
    const { data: created, error } = await admin
      .from("restaurants")
      .insert({ slug, name, status: "active" })
      .select("id")
      .single()
    if (error) throw error
    await admin.from("restaurant_branches").insert({ restaurant_id: created.id, name: "Main branch", is_default: true })
    await admin.from("restaurant_settings").insert({ restaurant_id: created.id })
    return created.id as string
  }

  async function ensureMember(restaurantId: string, userId: string, role: "owner" | "manager") {
    const { data } = await admin
      .from("restaurant_members")
      .select("id, status, role")
      .eq("restaurant_id", restaurantId)
      .eq("user_id", userId)
      .maybeSingle()
    if (data?.status === "active" && data.role === role) return
    if (data) {
      await admin
        .from("restaurant_members")
        .update({ status: "active", role, activated_at: new Date().toISOString(), deactivated_at: null })
        .eq("id", data.id)
      return
    }
    const { error } = await admin.from("restaurant_members").insert({
      restaurant_id: restaurantId,
      user_id: userId,
      role,
      status: "active",
      activated_at: new Date().toISOString(),
    })
    if (error) throw error
  }
}
