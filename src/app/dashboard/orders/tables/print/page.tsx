import { notFound, permanentRedirect } from "next/navigation"
import { isOrdersEnabled } from "@/lib/engines/order"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Table tags print from the one QR print view (UX audit Step 14). Old links 308 there. */
export default async function PrintTablesPage({ searchParams }: PageProps<"/dashboard/orders/tables/print">) {
  if (!isOrdersEnabled()) notFound()
  const { branch } = await searchParams
  permanentRedirect(`/dashboard/qr/print?tables=${typeof branch === "string" && UUID_RE.test(branch) ? branch : "all"}`)
}
