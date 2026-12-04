"use client"

import { useTransition } from "react"
import { Loader2Icon, MoreHorizontalIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { setRestaurantStatus } from "../actions"
import type { RESTAURANT_STATUSES } from "../schemas"

type Status = (typeof RESTAURANT_STATUSES)[number]

const TRANSITIONS: Record<Status, { to: Status; label: string; destructive?: boolean }[]> = {
  pending: [
    { to: "active", label: "Approve" },
    { to: "archived", label: "Archive", destructive: true },
  ],
  active: [
    { to: "suspended", label: "Suspend", destructive: true },
    { to: "archived", label: "Archive", destructive: true },
  ],
  suspended: [
    { to: "active", label: "Reactivate" },
    { to: "archived", label: "Archive", destructive: true },
  ],
  archived: [],
}

export function StatusActions({
  restaurantId,
  name,
  status,
  className,
}: {
  restaurantId: string
  name: string
  status: Status
  /** Trigger styling override, e.g. for dark headers. */
  className?: string
}) {
  const [pending, startTransition] = useTransition()
  const options = TRANSITIONS[status]
  if (options.length === 0) return null

  function change(to: Status, destructive?: boolean) {
    if (destructive && !window.confirm(`${to === "archived" ? "Archive" : "Suspend"} ${name}? Its public page goes offline.`)) {
      return
    }
    startTransition(async () => {
      const result = await setRestaurantStatus({ restaurantId, status: to })
      if (result.ok) toast.success(`${name}: ${to}`)
      else toast.error(result.error)
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" className={className} aria-label={`Change status of ${name}`} disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" /> : <MoreHorizontalIcon />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {options.map((o) => (
          <DropdownMenuItem
            key={o.to}
            onSelect={() => change(o.to, o.destructive)}
            className={o.destructive ? "text-destructive focus:text-destructive" : undefined}
          >
            {o.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
