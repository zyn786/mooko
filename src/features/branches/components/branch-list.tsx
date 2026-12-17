"use client"

import { useTransition } from "react"
import Link from "next/link"
import { MapPinIcon, PencilIcon, PhoneIcon, Trash2Icon, UsersIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StableText } from "@/components/ui/stable-text"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { deleteBranch, setBranchActive } from "@/features/restaurants/actions"
import { formatPhoneForDisplay } from "@/lib/phone"
import type { Branch } from "../queries"
import { BranchDialog } from "./branch-dialog"

export function BranchList({
  restaurantId,
  branches,
}: {
  restaurantId: string
  /** staffCount: active staff assigned to the branch (owners/managers see every branch). */
  branches: (Branch & { staffCount: number })[]
}) {
  const [pending, startTransition] = useTransition()

  function toggle(branch: Branch, active: boolean) {
    startTransition(async () => {
      const result = await setBranchActive({ restaurantId, branchId: branch.id, active })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  function remove(branch: Branch) {
    startTransition(async () => {
      const result = await deleteBranch({ restaurantId, branchId: branch.id })
      if (result.ok) toast.success(result.message ?? "Branch removed.")
      else toast.error(result.error)
    })
  }

  return (
    // min-w-0: grid items default to min-width:auto, so a long (truncated) name would widen the page.
    // Phones: one inset grouped list (rows split by hairlines); cards from 640px.
    <ul className="grid gap-3 md:grid-cols-2 [&>li]:min-w-0 max-sm:gap-0 max-sm:divide-y max-sm:overflow-hidden max-sm:rounded-2xl max-sm:bg-white max-sm:border">
      {branches.map((branch) => (
        <li key={branch.id}>
          <Card className={cn("max-sm:rounded-none max-sm:bg-transparent max-sm:py-3.5 max-sm:border-0", !branch.isActive && "opacity-70")}>
            <CardContent className="space-y-3 max-sm:space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-heading text-[1.0625rem] font-semibold break-words sm:text-base">{branch.name}</p>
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
              <div className="space-y-1 text-[0.9375rem] text-muted-foreground sm:text-sm">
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
                <p className="flex items-center gap-2">
                  <UsersIcon className="size-4 shrink-0" aria-hidden />
                  <Link href="/dashboard/staff" className="relative hit-target underline-offset-4 hover:underline">
                    {/* Owners and managers work at every branch, so they aren't counted here. */}
                    {branch.staffCount
                      ? `Owners, managers and ${branch.staffCount} staff`
                      : "Owners and managers"}
                  </Link>
                </p>
              </div>
              {!branch.isDefault ? (
                <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 border-t pt-3 text-sm">
                  <label className="flex items-center gap-3">
                    <Switch
                      checked={branch.isActive}
                      disabled={pending}
                      onCheckedChange={(v) => toggle(branch, v)}
                      aria-label={`${branch.name} active`}
                    />
                    <StableText value={branch.isActive ? "Active" : "Inactive"} options={["Active", "Inactive"]} className="justify-items-start" />
                  </label>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        className="h-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        disabled={pending}
                      >
                        <Trash2Icon aria-hidden />
                        Remove
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove {branch.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This can&apos;t be undone. QR and NFC codes linked to this branch keep working and still open your
                          restaurant page. Its Wi-Fi details and staff branch assignments are removed. To hide it for now, turn it
                          off instead.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-white hover:bg-destructive/90"
                          onClick={() => remove(branch)}
                        >
                          Remove branch
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ) : (
                <p className="border-t pt-3 text-xs text-muted-foreground">
                  Your main branch is always on and can&apos;t be removed.
                </p>
              )}
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}
