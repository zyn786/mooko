import { NextResponse } from "next/server"
import { z } from "zod"
import { getSessionUser } from "@/features/auth/session"
import { createClient } from "@/lib/supabase/server"

const noStore = { "Cache-Control": "private, no-store" }

/** How often a code was scanned. The setup's test scan asks every few seconds until it goes up. */
export async function GET(_request: Request, { params }: RouteContext<"/api/qr/[id]/scans">) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return new NextResponse("Not found", { status: 404, headers: noStore })
  if (!(await getSessionUser())) return new NextResponse("Sign in required", { status: 401, headers: noStore })

  // RLS: only owners and managers of the restaurant can read the code.
  const supabase = await createClient()
  const { data } = await supabase.from("access_points").select("scan_count").eq("id", id).maybeSingle()
  if (!data) return new NextResponse("Not found", { status: 404, headers: noStore })
  return NextResponse.json({ scans: data.scan_count }, { headers: noStore })
}
