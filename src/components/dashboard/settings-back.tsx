import Link from "next/link"
import { ChevronLeftIcon } from "lucide-react"

/** Back link for pages that live under the Settings hub (profile, branches, team, billing…). */
export function SettingsBack() {
  return (
    <Link
      href="/dashboard/settings"
      className="pressable relative -ml-1 mb-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-sm font-medium text-muted-foreground hover:text-foreground"
    >
      <ChevronLeftIcon className="size-4" aria-hidden />
      Settings
    </Link>
  )
}
