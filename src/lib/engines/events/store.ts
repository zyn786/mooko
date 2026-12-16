import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"
import type { ClaimedDelivery, DeliveryStatus, EventActor, EventPayload, EventStore, PublishInput } from "./types"

/** Event store over the service-role client (RPCs in 20261216120000_v2_event_engine.sql). */
export function supabaseEventStore(admin: SupabaseClient<Database>): EventStore {
  return {
    async publish(input: PublishInput) {
      const { data, error } = await admin.rpc("events_publish", {
        p_type: input.type,
        p_idempotency_key: input.idempotencyKey,
        p_payload: input.payload ?? {},
        p_restaurant: input.restaurantId ?? undefined,
        p_branch: input.branchId ?? undefined,
        p_actor_type: input.actor?.type ?? "system",
        p_actor_id: input.actor?.id ?? undefined,
        p_subject_id: input.subjectId ?? undefined,
        p_occurred_at: input.occurredAt?.toISOString(),
      })
      if (error || !data) throw new Error(`events.publish failed: ${error?.message ?? "no id returned"}`)
      return data
    },

    async claim(limit: number, leaseSeconds: number): Promise<ClaimedDelivery[]> {
      const { data, error } = await admin.rpc("events_claim", { p_limit: limit, p_lease_seconds: leaseSeconds })
      if (error) throw new Error(`events.claim failed: ${error.message}`)
      return (data ?? []).map((row) => ({
        deliveryId: row.delivery_id,
        claimToken: row.claim_token,
        handler: row.handler,
        attempt: row.attempt,
        event: {
          id: row.event_id,
          type: row.type,
          restaurantId: row.restaurant_id ?? null,
          branchId: row.branch_id ?? null,
          actor: { type: row.actor_type as EventActor["type"], id: row.actor_id ?? null },
          subjectId: row.subject_id ?? null,
          payload: (row.payload ?? {}) as EventPayload,
          schemaVersion: row.schema_version,
          occurredAt: new Date(row.occurred_at),
        },
      }))
    },

    async complete(deliveryId: string, claimToken: string, error: string | null) {
      const { data, error: rpcError } = await admin.rpc("events_complete", {
        p_delivery: deliveryId,
        p_claim_token: claimToken,
        p_error: error ?? undefined,
      })
      if (rpcError) throw new Error(`events.complete failed: ${rpcError.message}`)
      return (data ?? null) as DeliveryStatus | null
    },

    async runScheduler(now?: Date) {
      const { data, error } = await admin.rpc("events_run_scheduler", now ? { p_now: now.toISOString() } : {})
      if (error) throw new Error(`events.runScheduler failed: ${error.message}`)
      return data ?? 0
    },
  }
}
