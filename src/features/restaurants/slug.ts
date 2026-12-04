/** Must match the CHECK constraint on public.restaurants.slug. */
export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "app",
  "auth",
  "b",
  "dashboard",
  "login",
  "logout",
  "register",
  "super-admin",
  "terminal",
  "wallet",
  "www",
  "mooko",
  "support",
  "help",
  "static",
  "assets",
  "new",
  "edit",
])

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** "Café Ümit & Sons" → "cafe-umit-sons" */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "")
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 3 && slug.length <= 48 && SLUG_PATTERN.test(slug) && !RESERVED_SLUGS.has(slug)
}
