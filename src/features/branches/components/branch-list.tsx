"use client"

import { useTransition } from "react"
import { MapPinIcon, PencilIcon, PhoneIcon } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { setBranchActive } from "@/features/restaurants/actions"
import { formatPhoneForDisplay } from "@/lib/phone"
import type { Branch } from "../queries"
import { BranchDialog } from "./branch-dialog"

export function BranchList({ restaurantId, branches }: { restaurantId: string; branches: Branch[] }) {
  const [pending, startTransition] = useTransition()

  function toggle(branch: Branch, active: boolean) {
    startTransition(async () => {
      const result = await setBranchActive({ restaurantId, branchId: branch.id, active })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {branches.map((branch) => (
        <li key={branch.id}>
          <Card className={branch.isActive ? "" : "opacity-70"}>
            <CardContent className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-heading font-semibold">{branch.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {branch.isDefault ? <Badge>Main</Badge> : null}
                    {!branch.isActive ? <Badge variant="outline">Inactive</Badge> : null}
                  </div>
                </div>
                <BranchDialog
                  restaurantId={restaurantId}
                  branch={branch}
                  trigger={
                    <Button variant="ghost" size="icon-lg" aria-label={`Edit ${branch.name}`}>
                      <PencilIcon />
                    </Button>
                  }
                />
              </div>
              <div className="space-y-1 text-sm text-muted-foreground">
                {branch.address || branch.city ? (
                  <p className="flex items-start gap-2">
                    <MapPinIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span>{[branch.address, branch.city].filter(Boolean).join(", ")}</span>
                  </p>
                ) : (
                  <p>No address yet.</p>
                )}
                {branch.phone ? (
                  <p className="flex items-center gap-2">
                    <PhoneIcon className="size-4 shrink-0" aria-hidden />
                    {formatPhoneForDisplay(branch.phone)}
                  </p>
                ) : null}
              </div>
              {!branch.isDefault ? (
                <label className="flex min-h-11 items-center justify-between gap-3 border-t pt-3 text-sm">
                  <span>Active</span>
                  <Switch
                    checked={branch.isActive}
                    disabled={pending}
                    onCheckedChange={(v) => toggle(branch, v)}
                    aria-label={`${branch.name} active`}
                  />
                </label>
              ) : null}
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}
