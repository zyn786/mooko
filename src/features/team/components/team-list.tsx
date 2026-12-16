"use client"

import { useTransition } from "react"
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
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { changeMemberRole, setMemberActive } from "../actions"
import type { TeamMember } from "../queries"
import { BranchesDialog, branchSummary } from "./branches-dialog"

const STATUS_LABEL = { active: "Active", invited: "Invited", deactivated: "No access" } as const

export function TeamList({
  members,
  currentUserId,
  canManage,
  branches,
  managerBranches = false,
}: {
  members: TeamMember[]
  currentUserId: string
  /** Owners manage the whole team. Managers see the list read-only in V1. */
  canManage: boolean
  branches: { id: string; name: string }[]
  /** V2 analytics: managers can be limited to branches too. */
  managerBranches?: boolean
}) {
  const [pending, startTransition] = useTransition()
  const hasBranches = (role: TeamMember["role"]) => role === "staff" || (managerBranches && role === "manager")

  function run(action: () => Promise<{ ok: boolean; error?: string; message?: string }>) {
    startTransition(async () => {
      const result = await action()
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error ?? "Something went wrong.")
    })
  }

  return (
    // Phones: one inset grouped list (rows split by hairlines); cards from 640px.
    <ul className="space-y-3 max-sm:space-y-0 max-sm:divide-y max-sm:overflow-hidden max-sm:rounded-2xl max-sm:bg-white max-sm:border">
      {members.map((member) => {
        const isSelf = member.userId === currentUserId
        const editable = canManage && !isSelf
        const displayName = member.name || member.email || "Unknown"
        return (
          <li key={member.id}>
            <Card className={cn("max-sm:rounded-none max-sm:bg-transparent max-sm:py-3.5 max-sm:border-0", member.status === "deactivated" && "opacity-70")}>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="text-[1.0625rem] font-semibold break-words sm:text-base sm:font-medium">
                    {displayName}
                    {isSelf ? <span className="text-muted-foreground"> (you)</span> : null}
                  </p>
                  {member.name && member.email ? <p className="text-[0.9375rem] break-all text-muted-foreground sm:text-sm">{member.email}</p> : null}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge variant={member.status === "active" ? "secondary" : "outline"}>{STATUS_LABEL[member.status]}</Badge>
                    {hasBranches(member.role) && !(editable && branches.length > 1) ? (
                      <Badge variant="outline">{branchSummary(member.branchIds, branches.length)}</Badge>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {editable && member.status !== "deactivated" ? (
                    <Select
                      value={member.role}
                      disabled={pending}
                      onValueChange={(role) => run(() => changeMemberRole({ memberId: member.id, role }))}
                    >
                      <SelectTrigger className="h-11 w-36" aria-label={`Role for ${displayName}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="owner">Owner</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                        <SelectItem value="staff">Staff</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className="px-1 text-sm font-medium capitalize">{member.role}</span>
                  )}

                  {editable && hasBranches(member.role) && member.status !== "deactivated" && branches.length > 1 ? (
                    <BranchesDialog
                      memberId={member.id}
                      memberName={displayName}
                      branches={branches}
                      selected={member.branchIds}
                      description={
                        member.role === "manager"
                          ? "Managers see guest and loyalty numbers only for these branches. Leave everything unticked for all branches."
                          : undefined
                      }
                    />
                  ) : null}

                  {editable ? (
                    member.status === "deactivated" ? (
                      <Button
                        variant="outline"
                        className="h-11 bg-white"
                        disabled={pending}
                        onClick={() => run(() => setMemberActive({ memberId: member.id, active: true }))}
                      >
                        Restore access
                      </Button>
                    ) : (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" className="h-11 text-destructive" disabled={pending}>
                            Remove access
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remove {displayName}&apos;s access?</AlertDialogTitle>
                            <AlertDialogDescription>
                              They will immediately lose access to this restaurant&apos;s dashboard. You can restore access later.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => run(() => setMemberActive({ memberId: member.id, active: false }))}>
                              Remove access
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )
                  ) : null}
                </div>
              </CardContent>
            </Card>
          </li>
        )
      })}
    </ul>
  )
}
