#!/usr/bin/env node
/**
 * Pre-deploy env check. Reads the current environment (use `node --env-file=.env.production.local`)
 * and reports missing or malformed variables. Prints names only, never values.
 *
 *   pnpm check:env                   # uses .env.local
 *   node --env-file=.env.prod scripts/check-env.mjs --production
 */
const production = process.argv.includes("--production")

/** required: must be set in production. public: must be NEXT_PUBLIC_ (browser-safe). */
const VARS = [
  {
    name: "NEXT_PUBLIC_APP_URL",
    required: true,
    check: (v) => !production || v.startsWith("https://") || "must be https:// in production",
  },
  {
    name: "NEXT_PUBLIC_SUPABASE_URL",
    required: true,
    check: (v) => /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(v) || "expected https://<ref>.supabase.co",
  },
  {
    name: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    required: true,
    check: (v) => v.startsWith("sb_publishable_") || "expected sb_publishable_…",
  },
  { name: "SUPABASE_SERVICE_ROLE_KEY", required: true, secret: true },
  {
    name: "APP_ENCRYPTION_KEY",
    required: true,
    secret: true,
    check: (v) => /^[0-9a-f]{64}$/i.test(v) || Buffer.from(v, "base64").length === 32 || "need 32 bytes: 64 hex chars or base64",
  },
  { name: "CRON_SECRET", required: true, secret: true, check: (v) => v.length >= 32 || "use at least 32 characters" },
  { name: "RESEND_API_KEY", required: true, secret: true, check: (v) => v.startsWith("re_") || "expected re_…" },
  {
    name: "RESEND_FROM_EMAIL",
    required: true,
    check: (v) => /<[^@>]+@[^>]+>$|^[^@\s]+@[^@\s]+$/.test(v) || 'expected "Name <addr@domain>"',
  },
  { name: "CLOUDINARY_CLOUD_NAME", required: true },
  { name: "CLOUDINARY_API_KEY", required: true, secret: true },
  { name: "CLOUDINARY_API_SECRET", required: true, secret: true },
  { name: "NEXT_PUBLIC_TURNSTILE_SITE_KEY", required: true },
  { name: "TURNSTILE_SECRET_KEY", required: true, secret: true },
  // V2 feature flags: optional, default off. Anything but "on" or "off" is a typo that silently means off.
  { name: "V2_EVENTS", required: false, check: (v) => v === "on" || v === "off" || 'use "on" or "off"' },
  { name: "V2_IDENTITY", required: false, check: (v) => v === "on" || v === "off" || 'use "on" or "off"' },
  // HMAC key for counter-staff PINs (V2 identity). Never stored in the database.
  { name: "STAFF_PIN_PEPPER", required: false, secret: true, check: (v) => v.length >= 32 || "use at least 32 characters" },
  { name: "V2_CUSTOMERS", required: false, check: (v) => v === "on" || v === "off" || 'use "on" or "off"' },
  // Meta WhatsApp Cloud API, inbound verification only (V2 customers).
  { name: "WHATSAPP_APP_SECRET", required: false, secret: true, check: (v) => /^[0-9a-f]{32}$/i.test(v) || "expected the 32-hex Meta app secret" },
  { name: "WHATSAPP_VERIFY_TOKEN", required: false, secret: true, check: (v) => v.length >= 16 || "use at least 16 characters" },
  { name: "WHATSAPP_PHONE_NUMBER_ID", required: false, check: (v) => /^\d{5,20}$/.test(v) || "expected the numeric phone number id" },
  { name: "WHATSAPP_BUSINESS_NUMBER", required: false, check: (v) => /^\+[1-9]\d{7,14}$/.test(v) || "use E.164, e.g. +923001234567" },
  { name: "V2_LOYALTY", required: false, check: (v) => v === "on" || v === "off" || 'use "on" or "off"' },
  { name: "V2_NOTIFICATIONS", required: false, check: (v) => v === "on" || v === "off" || 'use "on" or "off"' },
  { name: "V2_ANALYTICS", required: false, check: (v) => v === "on" || v === "off" || 'use "on" or "off"' },
  { name: "V2_ORDERS", required: false, check: (v) => v === "on" || v === "off" || 'use "on" or "off"' },
  { name: "V2_BROADCASTS", required: false, check: (v) => v === "on" || v === "off" || 'use "on" or "off"' },
  // Web push (V2 notifications). Generate with `pnpm exec web-push generate-vapid-keys`. The public key is sent to browsers by the server (not NEXT_PUBLIC_).
  { name: "VAPID_PUBLIC_KEY", required: false, check: (v) => /^[A-Za-z0-9_-]{80,100}$/.test(v) || "expected the base64url VAPID public key" },
  { name: "VAPID_PRIVATE_KEY", required: false, secret: true, check: (v) => /^[A-Za-z0-9_-]{40,50}$/.test(v) || "expected the base64url VAPID private key" },
  { name: "VAPID_SUBJECT", required: false, check: (v) => /^(mailto:|https:\/\/)/.test(v) || "use mailto:you@domain or an https URL" },
  // DeepSeek: the menu scan and "Help me choose" (V2_AI_PICKS). Without a key both are hidden.
  { name: "DEEPSEEK_API_KEY", required: false, secret: true, check: (v) => v.startsWith("sk-") && !v.startsWith("sk-ant-") || "expected a DeepSeek key, sk-…" },
  { name: "V2_AI_PICKS", required: false, check: (v) => v === "on" || v === "off" || 'use "on" or "off"' },
  { name: "MENU_IMPORT_DAILY_LIMIT", required: false, check: (v) => (/^\d+$/.test(v) && +v >= 1 && +v <= 100) || "use a whole number from 1 to 100" },
]

let errors = 0
let warnings = 0
for (const v of VARS) {
  const value = process.env[v.name]
  if (!value) {
    if (v.required && production) {
      console.log(`MISSING  ${v.name}`)
      errors++
    } else {
      console.log(`unset    ${v.name}${v.required ? " (required in production)" : ""}`)
      warnings++
    }
    continue
  }
  const result = v.check ? v.check(value) : true
  if (result !== true) {
    console.log(`INVALID  ${v.name}: ${result}`)
    errors++
  } else {
    console.log(`ok       ${v.name}`)
  }
}

// Secrets must never be exposed to the browser.
for (const name of Object.keys(process.env)) {
  if (name.startsWith("NEXT_PUBLIC_") && /SECRET|SERVICE_ROLE|PRIVATE|API_KEY|PASSWORD/i.test(name)) {
    console.log(`DANGER   ${name} looks like a secret but is NEXT_PUBLIC_ (shipped to every browser)`)
    errors++
  }
}
// V2 identity needs the event engine (it publishes staff/device events) and the PIN pepper.
if (process.env.V2_IDENTITY === "on") {
  if (process.env.V2_EVENTS !== "on") {
    console.log("INVALID  V2_IDENTITY=on needs V2_EVENTS=on")
    errors++
  }
  if (!process.env.STAFF_PIN_PEPPER) {
    console.log("MISSING  STAFF_PIN_PEPPER (needed while V2_IDENTITY=on)")
    errors++
  }
}

// V2 customers need the event engine and the WhatsApp settings.
if (process.env.V2_CUSTOMERS === "on") {
  if (process.env.V2_EVENTS !== "on") {
    console.log("INVALID  V2_CUSTOMERS=on needs V2_EVENTS=on")
    errors++
  }
  for (const name of ["WHATSAPP_APP_SECRET", "WHATSAPP_VERIFY_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_BUSINESS_NUMBER"]) {
    if (!process.env[name]) {
      console.log(`MISSING  ${name} (needed while V2_CUSTOMERS=on)`)
      errors++
    }
  }
}

// V2 loyalty needs the counter (identity) and customers, which need events.
// V2 orders: staff on the counter (identity) and guest profiles (customers), which need events.
if (process.env.V2_ORDERS === "on") {
  for (const dep of ["V2_EVENTS", "V2_IDENTITY", "V2_CUSTOMERS"]) {
    if (process.env[dep] !== "on") {
      console.log(`INVALID  V2_ORDERS=on needs ${dep}=on`)
      errors++
    }
  }
}
// V2 broadcasts: guest consents (customers) and the notification engine, which need events.
if (process.env.V2_BROADCASTS === "on") {
  for (const dep of ["V2_EVENTS", "V2_CUSTOMERS", "V2_NOTIFICATIONS"]) {
    if (process.env[dep] !== "on") {
      console.log(`INVALID  V2_BROADCASTS=on needs ${dep}=on`)
      errors++
    }
  }
}
if (process.env.V2_AI_PICKS === "on" && !process.env.DEEPSEEK_API_KEY) {
  console.log("MISSING  DEEPSEEK_API_KEY (needed while V2_AI_PICKS=on)")
  errors++
}
if (process.env.V2_ANALYTICS === "on" && process.env.V2_EVENTS !== "on") {
  console.log("INVALID  V2_ANALYTICS=on needs V2_EVENTS=on")
  errors++
}
if (process.env.V2_NOTIFICATIONS === "on") {
  if (process.env.V2_EVENTS !== "on") {
    console.log("INVALID  V2_NOTIFICATIONS=on needs V2_EVENTS=on")
    errors++
  }
  for (const name of ["VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"]) {
    if (!process.env[name]) {
      console.log(`MISSING  ${name} (needed while V2_NOTIFICATIONS=on)`)
      errors++
    }
  }
}
if (process.env.V2_LOYALTY === "on") {
  for (const dep of ["V2_EVENTS", "V2_IDENTITY", "V2_CUSTOMERS"]) {
    if (process.env[dep] !== "on") {
      console.log(`INVALID  V2_LOYALTY=on needs ${dep}=on`)
      errors++
    }
  }
}

// Owner decision 2026-12-11: PAYKARO (kriyplhzbsveafxbutew) is the production database; there is no
// separate staging DB. Any other project ref in production is a mistake worth flagging.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
if (production && supabaseUrl && !supabaseUrl.includes("kriyplhzbsveafxbutew")) {
  console.log("warning  NEXT_PUBLIC_SUPABASE_URL is not the production project (kriyplhzbsveafxbutew)")
  warnings++
}

console.log(`\n${errors} error(s), ${warnings} warning(s)`)
process.exit(errors ? 1 : 0)
