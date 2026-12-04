import { NextResponse } from "next/server"
import { connection } from "next/server"
import { createPublicClient } from "@/lib/supabase/public"

/**
 * Uptime check for monitors and the post-deploy smoke test. Public and cheap: one indexed
 * read of the public plans table as `anon` (no secrets, no tenant data). Returns 200 when the
 * app and database answer, 503 otherwise. Never cached (the service worker skips /api too).
 */
export async function GET() {
  await connection()
  const started = Date.now()
  let database: "ok" | "down" = "down"
  try {
    const { error } = await createPublicClient()
      .from("plans")
      .select("id", { head: true, count: "exact" })
      .abortSignal(AbortSignal.timeout(3000))
    database = error ? "down" : "ok"
  } catch {
    database = "down"
  }
  const ok = database === "ok"
  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      database,
      latencyMs: Date.now() - started,
      // Which build is live (Vercel sets this); helps confirm a deploy or rollback.
      version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
      time: new Date().toISOString(),
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  )
}
