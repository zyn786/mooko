"use client"

import { useState, useTransition } from "react"
import { CheckIcon, CopyIcon, Loader2Icon, UserPlusIcon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { StableText } from "@/components/ui/stable-text"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { inviteMember } from "../actions"
import type { TeamRole } from "../schemas"

const ROLE_HINT: Record<TeamRole, string> = {
  owner: "Owners have full access, including team and ownership.",
  manager: "Managers run the profile, menu and day-to-day operations.",
  staff: "Staff can only mark menu items sold out and read feedback (no guest contact details).",
}

export function InviteDialog({ restaurantId }: { restaurantId: string }) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const [role, setRole] = useState<TeamRole>("manager")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [shareLink, setShareLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  function reset(next: boolean) {
    setOpen(next)
    if (!next) {
      setErrors({})
      setShareLink(null)
      setCopied(false)
      setRole("manager")
    }
  }

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await inviteMember({
        restaurantId,
        email: String(formData.get("email") ?? ""),
        fullName: String(formData.get("fullName") ?? ""),
        role,
      })
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? "Invited.")
      if (result.data && !result.data.emailed) setShareLink(result.data.loginUrl)
      else reset(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button className="h-12 sm:h-11">
          <UserPlusIcon aria-hidden />
          Invite
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a team member</DialogTitle>
          <DialogDescription>
            They sign in with this email using a one-time code. Access starts after their first sign-in.
          </DialogDescription>
        </DialogHeader>

        {shareLink ? (
          <div className="space-y-4">
            <p className="text-sm">
              Email delivery isn&apos;t set up yet, so no email was sent. Share this link — they must sign in with the invited
              email address:
            </p>
            <div className="flex gap-2">
              <Input readOnly value={shareLink} className="h-12 sm:h-11" aria-label="Sign-in link" />
              <Button
                type="button"
                variant="outline"
                className="h-12 sm:h-11"
                onClick={async () => {
                  await navigator.clipboard.writeText(shareLink)
                  setCopied(true)
                }}
              >
                {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
                <StableText value={copied ? "Copied" : "Copy"} options={["Copy", "Copied"]} />
              </Button>
            </div>
            <DialogFooter>
              <Button type="button" className="h-12 sm:h-11" onClick={() => reset(false)}>
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form action={onSubmit} className="space-y-4" noValidate>
            <FormField id="invite-email" label="Email" error={errors.email}>
              <Input
                id="invite-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="off"
                required
                className="h-12 sm:h-11"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={describedBy("invite-email", errors.email)}
              />
            </FormField>
            <FormField id="invite-name" label="Name (optional)" error={errors.fullName}>
              <Input id="invite-name" name="fullName" autoComplete="off" className="h-12 sm:h-11" />
            </FormField>
            <FormField id="invite-role" label="Role" hint={ROLE_HINT[role]}>
              <Select value={role} onValueChange={(v) => setRole(v as TeamRole)}>
                <SelectTrigger id="invite-role" className="h-12 w-full sm:h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                  <SelectItem value="owner">Owner</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <DialogFooter>
              <Button type="submit" className="h-11 w-full sm:w-auto" disabled={pending}>
                {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                Send invitation
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
