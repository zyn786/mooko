// Pure: plan-limit vocabulary shared by the pricing page, the dashboard prompts and error mapping.
// Limits themselves live in public.plans.limits (admin-editable) and are enforced in Postgres
// (BEFORE INSERT triggers, see migration 20261204081145_plan_limits). Never only in the UI.

export const LIMIT_KINDS = ["branches", "menu_items", "team_members", "access_points"] as const
export type LimitKind = (typeof LIMIT_KINDS)[number]

/** null = unlimited. */
export type PlanLimits = Partial<Record<LimitKind, number | null>>
export type Usage = { used: number; limit: number | null }
export type PlanUsage = Record<LimitKind, Usage>

const LABELS: Record<LimitKind, { one: string; many: string; manage: string }> = {
  branches: { one: "branch", many: "branches", manage: "/dashboard/branches" },
  menu_items: { one: "menu item", many: "menu items", manage: "/dashboard/menu" },
  team_members: { one: "team member", many: "team members", manage: "/dashboard/staff" },
  access_points: { one: "QR / NFC code", many: "QR / NFC codes", manage: "/dashboard/qr" },
}

export function limitNoun(kind: LimitKind, n: number) {
  return n === 1 ? LABELS[kind].one : LABELS[kind].many
}

export function limitManageHref(kind: LimitKind) {
  return LABELS[kind].manage
}

/** "5 QR / NFC codes", "Unlimited branches". */
export function formatLimit(kind: LimitKind, limit: number | null | undefined) {
  if (limit === null || limit === undefined) return `Unlimited ${LABELS[kind].many}`
  return `${limit.toLocaleString("en-PK")} ${limitNoun(kind, limit)}`
}

/** Owners are prompted at 80% (near) and 100% (full). Unlimited is always "ok". */
export const NEAR_LIMIT_RATIO = 0.8
export type LimitState = "ok" | "near" | "full"

export function limitState({ used, limit }: Usage): LimitState {
  if (limit === null) return "ok"
  if (limit <= 0 || used >= limit) return "full"
  return used / limit >= NEAR_LIMIT_RATIO ? "near" : "ok"
}

function toLimit(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null
}

/** Parses the jsonb returned by the plan_usage RPC; anything malformed counts as unlimited. */
export function parsePlanUsage(raw: unknown): PlanUsage {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, { used?: unknown; limit?: unknown } | undefined>
  return Object.fromEntries(
    LIMIT_KINDS.map((k) => {
      const u = obj[k]
      const used = typeof u?.used === "number" && u.used >= 0 ? Math.floor(u.used) : 0
      return [k, { used, limit: toLimit(u?.limit) }]
    }),
  ) as PlanUsage
}

/** Parses plans.limits jsonb. */
export function parsePlanLimits(raw: unknown): PlanLimits {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  return Object.fromEntries(LIMIT_KINDS.map((k) => [k, toLimit(obj[k])])) as PlanLimits
}

/** Message for the DB's plan_limit_reached error (detail = kind, hint = limit). */
export function limitReachedMessage(kind: string | null | undefined, limit: string | null | undefined) {
  const k = (LIMIT_KINDS as readonly string[]).includes(kind ?? "") ? (kind as LimitKind) : null
  const n = Number(limit)
  if (!k || !Number.isFinite(n)) return "You've reached your plan's limit. Upgrade your plan to add more."
  return `Your plan includes ${formatLimit(k, n)}. Upgrade your plan to add more. Everything you already have keeps working.`
}
