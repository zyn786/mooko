"use server"

import { refresh } from "next/cache"
import { z } from "zod"
import { isV2Enabled } from "@/config/flags"
import { requireAdminAal2 } from "@/features/super-admin/guard"
import type { ActionResult } from "@/lib/action-result"
import { replayDelivery } from "@/lib/engines/events"

const replaySchema = z.object({ id: z.uuid() })

/** Super Admin: put a dead or failing event delivery back in the queue. */
export async function replayEventDelivery(input: unknown): Promise<ActionResult> {
  if (!isV2Enabled("EVENTS")) return { ok: false, error: "Not available." }
  const parsed = replaySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  if (!(await requireAdminAal2())) return { ok: false, error: "Admin verification required." }

  const result = await replayDelivery(parsed.data.id)
  if (!result.ok) {
    const error =
      result.reason === "forbidden"
        ? "Admin verification required."
        : result.reason === "not_replayable"
          ? "This delivery is already queued or done."
          : "Couldn't queue the replay. Try again."
    return { ok: false, error }
  }
  refresh()
  return { ok: true, message: "Queued. The next tick delivers it (within a minute)." }
}
