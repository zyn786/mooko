/**
 * Builds the Supabase Auth email template from the shared mailer layout, so the sign-in email
 * looks like every other Mooko email. Supabase sends it over SMTP and fills in {{ .Token }} etc.
 *
 *   pnpm email:auth-templates          # write supabase/templates/magic_link.html
 *
 * Local stack: supabase/config.jsonc points auth.email.template.magic_link at the file.
 * Production: paste the file into Supabase → Authentication → Emails → Magic Link, with the
 * subject printed below (docs/v2/M2-mailer.md).
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { authSignInEmail } from "../../src/lib/mailer/templates"

const email = authSignInEmail()
const dir = join(process.cwd(), "supabase", "templates")
mkdirSync(dir, { recursive: true })
writeFileSync(join(dir, "magic_link.html"), email.html)
console.log(`wrote supabase/templates/magic_link.html\nsubject: ${email.subject}`)
