import { after, NextResponse, type NextRequest } from "next/server"
import type { ScanResponse } from "@/features/menu-import/schema"
import { getSessionUser } from "@/features/auth/session"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { extractMenu, ImportError, menuImportDailyLimit, menuReader, readUploads } from "@/lib/menu-import"
import { isSameOrigin } from "@/lib/security/origin"
import { createClient } from "@/lib/supabase/server"

/** Reading a few menu pages takes 10-40 s; Vercel Hobby allows up to 60. */
export const maxDuration = 60
const DEADLINE_MS = 55_000
const noStore = { "Cache-Control": "no-store" }

function fail(error: ImportError) {
  const body: ScanResponse = { ok: false, error: error.code, message: error.message }
  return NextResponse.json(body, { status: error.status, headers: noStore })
}

/**
 * Menu scan: owners and managers upload photos or a PDF of their menu; the AI reads them into a
 * draft they review in the browser. Nothing is saved here: adding happens in a server action after
 * review. Each scan is logged (menu_import_runs) and limited per restaurant per day.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return fail(new ImportError("forbidden", "Forbidden"))
  // Signed out: the dialog expects this JSON shape, not a redirect to the sign-in page.
  if (!(await getSessionUser())) return fail(new ImportError("unauthorized", "Your session ended. Sign in again to scan a menu."))
  const access = await getRestaurantAccess(["owner", "manager"])
  if (access.kind !== "ok") return fail(new ImportError("forbidden", "Only owners and managers can scan a menu."))
  const read = menuReader()
  if (!read) return fail(new ImportError("unavailable", "Menu scanning isn't set up yet."))

  const form = await request.formData().catch(() => null)
  const restaurantId = String(form?.get("restaurantId") ?? "")
  if (!form || restaurantId !== access.active.restaurant.id) {
    return fail(new ImportError("forbidden", "Switch to this restaurant and try again."))
  }

  let files
  try {
    files = await readUploads(form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0))
  } catch (error) {
    if (error instanceof ImportError) return fail(error)
    throw error
  }

  const supabase = await createClient()
  const { data: runId, error: startError } = await supabase.rpc("menu_import_start", {
    p_restaurant: restaurantId,
    p_daily_limit: menuImportDailyLimit(),
  })
  if (startError || !runId) {
    if (startError?.message === "rate_limited") {
      return fail(new ImportError("rate_limited", "You've used today's menu scans. Try again tomorrow, or add items by hand."))
    }
    console.error("[menu-import] start failed", startError?.message)
    return fail(new ImportError("unavailable", "We couldn't start the scan. Please try again."))
  }

  const finish = (status: "ok" | "error", items: number, code: string | null) =>
    after(async () => {
      const { error } = await supabase.rpc("menu_import_finish", {
        p_run: runId,
        p_status: status,
        p_pages: files.length,
        p_items: items,
        p_error: code ?? "",
      })
      if (error) console.error("[menu-import] finish failed", error.message)
    })

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DEADLINE_MS)
  try {
    const result = await extractMenu(files, read, controller.signal)
    finish("ok", result.stats.items, null)
    const body: ScanResponse = { ok: true, ...result }
    return NextResponse.json(body, { headers: noStore })
  } catch (error) {
    if (error instanceof ImportError) {
      finish("error", 0, error.code)
      if (error.cause) console.error("[menu-import] scan failed", error.code, error.cause)
      return fail(error)
    }
    finish("error", 0, "unexpected")
    console.error("[menu-import] unexpected", error)
    return fail(new ImportError("provider_failed", "We couldn't read the menu. Please try again."))
  } finally {
    clearTimeout(timer)
  }
}
