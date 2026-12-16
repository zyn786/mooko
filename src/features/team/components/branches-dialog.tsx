"use client"

import { useState, useTransition } from "react"
import { Loader2Icon, MapPinIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { setMemberBranches } from "../actions"

export function branchSummary(selected: string[], total: number) {
  if (selected.length === 0 || selected.length === total) return "All branches"
  return `${selected.length} of ${total} branches`
}

/** Choose which branches a staff member (or, with V2 analytics, a manager) covers. None ticked = all. */
export function BranchesDialog({
  memberId,
  memberName,
  branches,
  selected,
  description = "Leave everything unticked to cover all branches.",
}: {
  memberId: string
  memberName: string
  branches: { id: string; name: string }[]
  selected: string[]
  description?: string
}) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<string[]>(selected)
  const [pending, startTransition] = useTransition()

  function save() {
    startTransition(async () => {
      // All ticked is the same as none: store "all" as an empty set.
      const ids = picked.length === branches.length ? [] : picked
      const result = await setMemberBranches({ memberId, branchIds: ids })
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        setOpen(false)
      } else toast.error(result.error)
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setPicked(selected)
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="h-11 bg-white" aria-label={`Branches for ${memberName}`}>
          <MapPinIcon aria-hidden /> {branchSummary(selected, branches.length)}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Branches for {memberName}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <ul className="space-y-1">
          {branches.map((b) => {
            const id = `branch-${memberId}-${b.id}`
            return (
              <li key={b.id} className="flex min-h-11 items-center gap-3 rounded-xl px-2 hover:bg-muted">
                <Checkbox
                  id={id}
                  checked={picked.includes(b.id)}
                  onCheckedChange={(v) =>
                    setPicked((p) => (v === true ? [...new Set([...p, b.id])] : p.filter((x) => x !== b.id)))
                  }
                />
                <label htmlFor={id} className="flex-1 cursor-pointer text-sm font-medium">
                  {b.name}
                </label>
              </li>
            )
          })}
        </ul>
        <DialogFooter>
          <Button type="button" className="h-11" onClick={save} disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Save branches
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
