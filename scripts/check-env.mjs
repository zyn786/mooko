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
// Owner decision 2026-12-11: PAYKARO (kriyplhzbsveafxbutew) is the production database; there is no
// separate staging DB. Any other project ref in production is a mistake worth flagging.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
if (production && supabaseUrl && !supabaseUrl.includes("kriyplhzbsveafxbutew")) {
  console.log("warning  NEXT_PUBLIC_SUPABASE_URL is not the production project (kriyplhzbsveafxbutew)")
  warnings++
}

console.log(`\n${errors} error(s), ${warnings} warning(s)`)
process.exit(errors ? 1 : 0)
