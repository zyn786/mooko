import "server-only"
import { createClient } from "@/lib/supabase/server"

/**
 * Super Admin views over the event engine. They run on the signed-in user's session, so RLS
 * (Super Admin with AAL2) decides what is visible, and the replay RPC re-checks the role.
 */

export type ProblemStatus = "dead" | "failed"

export type ProblemDelivery = {
  id: string
  handler: string
  status: ProblemStatus
  attempts: number
  lastError: string | null
  lastAttemptAt: string | null
  nextAttemptAt: string
  eventId: string
  eventType: string
  occurredAt: string
  restaurantName: string | null
}

const PAGE_SIZE = 50

export async function listProblemDeliveries(opts: { status: ProblemStatus; page?: number }) {
  const supabase = await createClient()
  const page = Math.max(1, opts.page ?? 1)
  const from = (page - 1) * PAGE_SIZE
  const [list, dead, failed] = await Promise.all([
    supabase
      .from("event_deliveries")
      .select(
        "id, handler, status, attempts, last_error, last_attempt_at, next_attempt_at, events!inner(id, type, occurred_at, restaurants(name))",
        { count: "exact" },
      )
      .eq("status", opts.status)
      .order("last_attempt_at", { ascending: false, nullsFirst: false })
      .range(from, from + PAGE_SIZE - 1),
    supabase.from("event_deliveries").select("id", { count: "exact", head: true }).eq("status", "dead"),
    supabase.from("event_deliveries").select("id", { count: "exact", head: true }).eq("status", "failed"),
  ])
  if (list.error) throw new Error(`Failed to load event deliveries: ${list.error.message}`)

  const rows: ProblemDelivery[] = (list.data ?? []).map((d) => ({
    id: d.id,
    handler: d.handler,
    status: d.status as ProblemStatus,
    attempts: d.attempts,
    lastError: d.last_error,
    lastAttemptAt: d.last_attempt_at,
    nextAttemptAt: d.next_attempt_at,
    eventId: d.events.id,
    eventType: d.events.type,
    occurredAt: d.events.occurred_at,
    restaurantName: d.events.restaurants?.name ?? null,
  }))
  return {
    rows,
    total: list.count ?? 0,
    pageSize: PAGE_SIZE,
    counts: { dead: dead.count ?? 0, failed: failed.count ?? 0 },
  }
}

export type ReplayResult = { ok: true } | { ok: false; reason: "forbidden" | "not_replayable" | "error" }

/** Puts a dead or failing delivery back in the queue (attempts reset). Audited in the database. */
export async function replayDelivery(deliveryId: string): Promise<ReplayResult> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_replay_event_delivery", { p_id: deliveryId })
  if (!error) return { ok: true }
  if (error.code === "42501") return { ok: false, reason: "forbidden" }
  if (error.message.includes("delivery_not_replayable")) return { ok: false, reason: "not_replayable" }
  console.error("[events] replay failed", error.message)
  return { ok: false, reason: "error" }
}
