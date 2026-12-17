import { notFound, permanentRedirect } from "next/navigation"
import { isOrdersEnabled } from "@/lib/engines/order"

/** Tables moved to QR & NFC → Table ordering tags (UX audit Step 14). Old links 308 there. */
export default function TablesPage() {
  if (!isOrdersEnabled()) notFound()
  permanentRedirect("/dashboard/qr#tables")
}
