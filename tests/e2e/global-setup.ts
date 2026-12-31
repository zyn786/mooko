import { ADMIN_EMAIL, adminClient, E2E, ensureUser, STATUS_RESTAURANT_SLUG } from "./support/fixtures"

/**
 * Seeds two restaurants on staging:
 *  - e2e-cafe:       owner = e2e-owner (active), manager = e2e-manager (active), staff = e2e-staff (active, all branches)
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
  const staffId = await ensureUser(E2E.staffEmail, "E2E Staff")
  const outsiderId = await ensureUser(E2E.outsiderEmail, "E2E Outsider")

  const cafeId = await ensureRestaurant(E2E.restaurantSlug, "E2E Café")
  const otherId = await ensureRestaurant(E2E.otherRestaurantSlug, "E2E Other Café")

  await ensureMember(cafeId, ownerId, "owner")
  await ensureMember(cafeId, managerId, "manager")
  const staffMemberId = await ensureMember(cafeId, staffId, "staff")
  await admin.from("member_branches").delete().eq("member_id", staffMemberId)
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

  // Public pages need an entitlement: every fixture restaurant starts each run on a fresh trial.
  for (const id of [cafeId, otherId, statusId]) await ensureFreshTrial(id)
  await admin.from("subscription_payments").delete().in("restaurant_id", [cafeId, otherId, statusId])

  // Leftovers from earlier admin runs.
  await admin.from("business_categories").delete().like("slug", "e2e-cat-%")
  await admin.from("plans").delete().like("slug", "e2e-plan-%")
  const extraAdminId = await ensureUser("e2e-admin2@test.mooko.app", "E2E Admin Two")
  await admin.from("user_roles").delete().eq("user_id", extraAdminId)

  // Remove test QR codes and menu categories left behind by earlier runs.
  await admin.from("access_points").delete().eq("restaurant_id", cafeId).like("label", "E2E QR %")
  await admin.from("menu_categories").delete().eq("restaurant_id", cafeId).like("name", "E2E Drinks %")
  // One lasting QR code: idor.spec.ts needs a real id to be refused.
  const { data: qr } = await admin.from("access_points").select("id").eq("restaurant_id", cafeId).eq("label", "Fixture QR").maybeSingle()
  if (!qr) {
    const { error } = await admin.from("access_points").insert({ restaurant_id: cafeId, code: "fxturecqr2", label: "Fixture QR" })
    if (error) throw error
  }

  // e2e-cafe is public; e2e-other-cafe stays unpublished (negative checks).
  await admin.from("feedback").delete().eq("restaurant_id", cafeId).like("message", "E2E feedback %")
  await ensureMenuFixtures(cafeId)
  await admin
    .from("restaurants")
    .update({
      is_published: true,
      status: "active",
      section_visibility: {},
      google_review_url: "https://g.page/r/e2e-test/review",
      address: "12 Test Road, Gulberg",
      city: "Lahore",
      phone: "+923001234567",
    })
    .eq("id", cafeId)
  await admin.from("restaurants").update({ is_published: false }).eq("id", otherId)

  await ensureBigFixture()

  /**
   * Stress fixture (Phase 9 edge cases): long mixed Urdu/English name, 150 menu items with
   * photos (long and Urdu item names), 3 branches, 10 team members. Menu rebuilt only when counts drift.
   */
  async function ensureBigFixture() {
    const bigOwnerId = await ensureUser(E2E.bigOwnerEmail, "E2E Big Owner")
    const id = await ensureRestaurant(E2E.bigRestaurantSlug, E2E.bigRestaurantName)
    await ensureMember(id, bigOwnerId, "owner")
    await ensureFreshTrial(id)
    await admin
      .from("restaurants")
      .update({
        name: E2E.bigRestaurantName,
        status: "active",
        is_published: true,
        description: "چائے، پراٹھا اور بہت کچھ. Chai, parathas and a very long list of things guests might want to try.",
        city: "Lahore",
      })
      .eq("id", id)

    const branchNames = ["Gulberg", "DHA Phase 5 — Commercial Area", "ماڈل ٹاؤن"]
    const { count: branchCount } = await admin
      .from("restaurant_branches")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", id)
    for (let i = branchCount ?? 0; i < 3; i++) {
      await admin.from("restaurant_branches").insert({ restaurant_id: id, name: branchNames[i]! })
    }
    const { count: teamCount } = await admin
      .from("restaurant_members")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", id)
    for (let i = teamCount ?? 0; i < 10; i++) {
      await admin.from("restaurant_members").insert({
        restaurant_id: id,
        invited_email: `e2e-big-team-${i}@test.mooko.app`,
        role: i % 2 ? "staff" : "manager",
        status: "invited",
      })
    }

    const { count: itemCount } = await admin
      .from("menu_items")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", id)
    if (itemCount === 150) return
    await admin.from("menus").delete().eq("restaurant_id", id)
    const { data: menu, error: menuError } = await admin.from("menus").insert({ restaurant_id: id }).select("id").single()
    if (menuError) throw menuError
    const photo = "https://res.cloudinary.com/demo/image/upload/sample.jpg"
    const categories = ["چائے · Chai", "Coffee", "Breakfast & all-day parathas", "Snacks", "Desserts", "Cold drinks"]
    for (const [ci, name] of categories.entries()) {
      const { data: cat, error: catError } = await admin
        .from("menu_categories")
        .insert({ restaurant_id: id, menu_id: menu.id, name, sort_order: ci })
        .select("id")
        .single()
      if (catError) throw catError
      const rows = Array.from({ length: 25 }, (_, i) => ({
        restaurant_id: id,
        category_id: cat.id,
        sort_order: i,
        name:
          i === 0
            ? "Extraordinarily long item name with saffron cardamom pistachio and rose syrup"
            : i % 5 === 1
              ? `کشمیری چائے ${ci}-${i}`
              : `Item ${ci}-${i + 1}`,
        description: i % 3 ? "Slow-cooked and served hot. Ask our team about allergens and the specials of the day." : null,
        image_url: i % 4 === 3 ? null : photo,
        price_minor: 15000 + i * 2500,
        is_featured: ci === 0 && i < 3,
        is_available: i % 9 !== 8,
      }))
      const { error } = await admin.from("menu_items").insert(rows)
      if (error) throw error
    }
  }

  /** Stable public menu: a featured item, a searchable item, and an empty category. */
  async function ensureMenuFixtures(restaurantId: string) {
    let { data: menu } = await admin.from("menus").select("id").eq("restaurant_id", restaurantId).limit(1).maybeSingle()
    if (!menu) {
      const created = await admin.from("menus").insert({ restaurant_id: restaurantId }).select("id").single()
      menu = created.data
    }
    const ensureCategory = async (name: string, sort: number) => {
      const { data } = await admin.from("menu_categories").select("id").eq("menu_id", menu!.id).eq("name", name).maybeSingle()
      if (data) return data.id as string
      const { data: c } = await admin
        .from("menu_categories")
        .insert({ restaurant_id: restaurantId, menu_id: menu!.id, name, sort_order: sort })
        .select("id")
        .single()
      return c!.id as string
    }
    const fixture = await ensureCategory("E2E Fixture", -2)
    await ensureCategory("E2E Empty", -1)
    const items = [
      { name: "Fixture Espresso", description: "Double shot, house blend", price_minor: 45000, is_featured: true },
      { name: "Fixture Kashmiri Chai", description: "Pink tea with pistachio", price_minor: 38050, is_featured: false },
    ]
    for (const [i, item] of items.entries()) {
      const { data } = await admin.from("menu_items").select("id").eq("category_id", fixture).eq("name", item.name).maybeSingle()
      if (data) {
        await admin
          .from("menu_items")
          .update({ ...item, is_available: true, is_visible: true })
          .eq("id", data.id)
      } else {
        await admin.from("menu_items").insert({ ...item, restaurant_id: restaurantId, category_id: fixture, sort_order: i })
      }
    }
  }

  async function ensureFreshTrial(restaurantId: string) {
    const { data: plan, error } = await admin.from("plans").select("id").eq("slug", "starter").single()
    if (error || !plan) throw new Error("starter plan missing")
    await admin
      .from("restaurant_subscriptions")
      .update({ status: "cancelled" })
      .eq("restaurant_id", restaurantId)
      .in("status", ["trialing", "active", "past_due"])
    const now = Date.now()
    const { error: insertError } = await admin.from("restaurant_subscriptions").insert({
      restaurant_id: restaurantId,
      plan_id: plan.id,
      status: "trialing",
      trial_started_at: new Date(now).toISOString(),
      trial_ends_at: new Date(now + 30 * 86_400_000).toISOString(),
      // Fixtures create far more rows than Starter allows; plan-limit behaviour has its own tests.
      custom_limits: { branches: 1000, menu_items: 10000, team_members: 1000, access_points: 10000 },
    })
    if (insertError) throw insertError
  }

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

  async function ensureMember(restaurantId: string, userId: string, role: "owner" | "manager" | "staff"): Promise<string> {
    const { data } = await admin
      .from("restaurant_members")
      .select("id, status, role")
      .eq("restaurant_id", restaurantId)
      .eq("user_id", userId)
      .maybeSingle()
    if (data?.status === "active" && data.role === role) return data.id as string
    if (data) {
      await admin
        .from("restaurant_members")
        .update({ status: "active", role, activated_at: new Date().toISOString(), deactivated_at: null })
        .eq("id", data.id)
      return data.id as string
    }
    const { data: created, error } = await admin
      .from("restaurant_members")
      .insert({
        restaurant_id: restaurantId,
        user_id: userId,
        role,
        status: "active",
        activated_at: new Date().toISOString(),
      })
      .select("id")
      .single()
    if (error) throw error
    return created.id as string
  }
}
