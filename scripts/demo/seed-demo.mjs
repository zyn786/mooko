// Seeds "Mooko Demo Café" on STAGING for product screenshots (marketing pages, docs).
// Clearly labelled as a demo; no real business, reviews or numbers are imitated.
// Idempotent: re-running resets the demo menu, feedback and visit history.
//
//   node --env-file=.env.local scripts/demo/seed-demo.mjs
//
// Refuses to run against anything but the staging project.
import { createClient } from "@supabase/supabase-js"
import { randomInt } from "node:crypto"

const STAGING_REF = "kriyplhzbsveafxbutew"
export const DEMO = {
  slug: "demo-cafe",
  name: "Mooko Demo Café",
  ownerEmail: "demo-owner@test.mooko.app",
  ownerName: "Ayesha Khan",
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error("Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (.env.local)")
if (!url.includes(STAGING_REF)) throw new Error(`Refusing to seed demo data outside staging (${STAGING_REF})`)
const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

const must = (res, what) => {
  if (res.error) throw new Error(`${what}: ${res.error.message}`)
  return res.data
}

const MENU = [
  {
    category: "Chai",
    items: [
      ["Doodh Patti", "Strong tea brewed in milk, cardamom on request", 220, false],
      ["Kashmiri Chai", "Pink tea, crushed pistachio and almond", 320, true],
      ["Karak Chai", "Slow-boiled, extra strong, a little sweet", 250, false],
      ["Kahwa", "Green tea with cinnamon, cardamom and almonds", 200, false],
    ],
  },
  {
    category: "Coffee",
    items: [
      ["Espresso", "Double shot", 350, false],
      ["Cappuccino", "Double shot, steamed milk, light foam", 520, false],
      ["Iced Spanish Latte", "Condensed milk, espresso, ice", 650, false],
    ],
  },
  {
    category: "Breakfast",
    items: [
      ["Halwa Puri", "Two puris, suji halwa, chana and aloo", 650, true],
      ["Aloo Paratha", "With mint raita and achar", 480, false],
      ["Anda Paratha", "Paratha with a masala omelette", 420, false],
      ["Chicken Cheese Omelette", "Three eggs, shredded chicken, cheddar, toast", 560, false],
    ],
  },
  {
    category: "Snacks & bakes",
    items: [
      ["Bun Kabab", "Shami kabab, egg, chutney, soft bun", 380, true],
      ["Chicken Patty", "Flaky puff pastry, spiced chicken", 180, false],
      ["Zeera Biscuits", "Box of 12, baked here every morning", 300, false],
      ["Chocolate Fudge Cake", "One slice", 520, false],
    ],
  },
]

const HOURS = Object.fromEntries(
  ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [d, [[d === "fri" ? "08:00" : "07:30", "23:00"]]]),
)

const FEEDBACK = [
  [5, "Kashmiri chai was perfect and the staff remembered our order from last week.", 1],
  [4, "Halwa puri was fresh. Weekend wait was a bit long, about 20 minutes.", 2],
  [2, "AC in the upstairs seating wasn't working on Saturday afternoon.", 3],
  [5, null, 4],
  [4, "Good Wi-Fi, quiet in the mornings. Would love a decaf option.", 6],
]

async function ensureUser(email, fullName) {
  const existing = must(await admin.from("profiles").select("id").eq("email", email).maybeSingle(), "profile")
  if (existing) return existing.id
  const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: fullName } })
  if (created.error) throw created.error
  return created.data.user.id
}

function code() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789"
  return Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("")
}

async function main() {
  const ownerId = await ensureUser(DEMO.ownerEmail, DEMO.ownerName)

  let restaurant = must(await admin.from("restaurants").select("id").eq("slug", DEMO.slug).maybeSingle(), "restaurant")
  if (!restaurant) {
    restaurant = must(
      await admin.from("restaurants").insert({ slug: DEMO.slug, name: DEMO.name, status: "active" }).select("id").single(),
      "create restaurant",
    )
    must(
      await admin.from("restaurant_branches").insert({ restaurant_id: restaurant.id, name: "Gulberg", is_default: true }),
      "branch",
    )
    must(await admin.from("restaurant_settings").insert({ restaurant_id: restaurant.id }), "settings")
  }
  const rid = restaurant.id

  must(
    await admin
      .from("restaurants")
      .update({
        name: DEMO.name,
        status: "active",
        is_published: true,
        description: "Chai, parathas and fresh bakes. A demo café for trying Mooko.",
        address: "Main Boulevard, Gulberg III",
        city: "Lahore",
        phone: "+924235710000",
        opening_hours: HOURS,
        section_visibility: {},
        logo_url: null,
        cover_url: null,
      })
      .eq("id", rid),
    "update restaurant",
  )

  // Owner membership
  const member = must(
    await admin.from("restaurant_members").select("id").eq("restaurant_id", rid).eq("user_id", ownerId).maybeSingle(),
    "member",
  )
  if (member) {
    must(await admin.from("restaurant_members").update({ role: "owner", status: "active" }).eq("id", member.id), "member update")
  } else {
    must(
      await admin
        .from("restaurant_members")
        .insert({
          restaurant_id: rid,
          user_id: ownerId,
          role: "owner",
          status: "active",
          activated_at: new Date().toISOString(),
        }),
      "member insert",
    )
  }

  // Subscription: a live trial so the public page is up.
  const plan = must(await admin.from("plans").select("id").eq("slug", "starter").single(), "starter plan")
  const live = must(
    await admin
      .from("restaurant_subscriptions")
      .select("id")
      .eq("restaurant_id", rid)
      .in("status", ["trialing", "active"])
      .maybeSingle(),
    "subscription",
  )
  if (!live) {
    const now = Date.now()
    must(
      await admin.from("restaurant_subscriptions").insert({
        restaurant_id: rid,
        plan_id: plan.id,
        status: "trialing",
        trial_started_at: new Date(now).toISOString(),
        trial_ends_at: new Date(now + 30 * 86_400_000).toISOString(),
      }),
      "trial",
    )
  }

  // Menu: rebuilt from MENU every run.
  must(await admin.from("menu_items").delete().eq("restaurant_id", rid), "clear items")
  must(await admin.from("menu_categories").delete().eq("restaurant_id", rid), "clear categories")
  let menu = must(await admin.from("menus").select("id").eq("restaurant_id", rid).limit(1).maybeSingle(), "menu")
  if (!menu) menu = must(await admin.from("menus").insert({ restaurant_id: rid }).select("id").single(), "create menu")
  for (const [ci, cat] of MENU.entries()) {
    const c = must(
      await admin
        .from("menu_categories")
        .insert({ restaurant_id: rid, menu_id: menu.id, name: cat.category, sort_order: ci })
        .select("id")
        .single(),
      "category",
    )
    must(
      await admin.from("menu_items").insert(
        cat.items.map(([name, description, pkr, featured], i) => ({
          restaurant_id: rid,
          category_id: c.id,
          name,
          description,
          price_minor: pkr * 100,
          is_featured: featured,
          sort_order: i,
        })),
      ),
      "items",
    )
  }

  // Table QR cards and a counter NFC tag.
  let points = must(await admin.from("access_points").select("id, kind").eq("restaurant_id", rid), "access points")
  if (points.length === 0) {
    points = must(
      await admin
        .from("access_points")
        .insert([
          { restaurant_id: rid, code: code(), kind: "qr", label: "Table cards", destination: "menu" },
          { restaurant_id: rid, code: code(), kind: "nfc", label: "Counter tag", destination: "profile" },
        ])
        .select("id, kind"),
      "create access points",
    )
  }

  // Feedback and 30 days of visits (anonymous, like real events).
  must(await admin.from("feedback").delete().eq("restaurant_id", rid), "clear feedback")
  must(
    await admin.from("feedback").insert(
      FEEDBACK.map(([rating, message, daysAgo]) => ({
        restaurant_id: rid,
        overall_rating: rating,
        message,
        created_at: new Date(Date.now() - daysAgo * 86_400_000 - randomInt(36_000_000)).toISOString(),
      })),
    ),
    "feedback",
  )
  must(await admin.from("engagement_events").delete().eq("restaurant_id", rid), "clear events")
  const events = []
  for (let d = 29; d >= 0; d--) {
    const weekend = [0, 6].includes(new Date(Date.now() - d * 86_400_000).getDay())
    const scans = 14 + randomInt(10) + (weekend ? 12 : 0) + Math.round((29 - d) * 0.4)
    for (let i = 0; i < scans; i++) {
      const at = new Date(Date.now() - d * 86_400_000 - randomInt(12 * 3_600_000)).toISOString()
      const point = points[randomInt(points.length)]
      events.push({ restaurant_id: rid, type: "scan", access_point_id: point.id, created_at: at })
      events.push({ restaurant_id: rid, type: "profile_view", created_at: at })
      if (randomInt(10) < 7) events.push({ restaurant_id: rid, type: "menu_view", created_at: at })
      if (randomInt(10) < 2) events.push({ restaurant_id: rid, type: "wifi_reveal", created_at: at })
    }
  }
  for (let i = 0; i < events.length; i += 500)
    must(await admin.from("engagement_events").insert(events.slice(i, i + 500)), "events")

  console.log(`Demo café ready: /b/${DEMO.slug} (${events.length} events, owner ${DEMO.ownerEmail})`)
}

await main()
