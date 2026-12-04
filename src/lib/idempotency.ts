import { z } from "zod"

/**
 * Idempotent creates: a form generates one `requestId` (uuid) when it opens and sends it with
 * every submit. The server uses it as the new row's primary key, so a double tap, a retry after
 * a slow network or a resubmit can never create a second row: the repeat hits the primary key
 * and is answered as "already done".
 */
export const requestIdSchema = z.uuid().optional()

/** Row id to insert: the client's request id when given, otherwise let the database pick. */
export function idFor(requestId: string | undefined): { id?: string } {
  return requestId ? { id: requestId } : {}
}

type IdLookup = {
  from: (table: never) => {
    select: (cols: "id") => { eq: (col: "id", v: string) => { maybeSingle: () => PromiseLike<{ data: unknown }> } }
  }
}

/**
 * Checked before limit checks: a repeat of a request that already succeeded (e.g. the one that
 * reached the plan limit) must answer "done", not "limit reached".
 */
export async function alreadyCreated(client: unknown, table: string, requestId: string | undefined): Promise<boolean> {
  if (!requestId) return false
  const { data } = await (client as IdLookup)
    .from(table as never)
    .select("id")
    .eq("id", requestId)
    .maybeSingle()
  return Boolean(data)
}

/** True when an insert failed only because this exact request already created the row. */
export function isRepeatInsert(error: { code?: string; message?: string } | null | undefined, table: string): boolean {
  return error?.code === "23505" && (error.message ?? "").includes(`"${table}_pkey"`)
}
