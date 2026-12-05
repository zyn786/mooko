"use client"

import type { ReactNode } from "react"
import { useFormStatus } from "react-dom"
import { Button } from "@/components/ui/button"
import { signOut } from "@/features/auth/actions"
import { clearRuntimeCaches } from "./service-worker"

/** Sign-out form that also clears the service worker's runtime caches on this device. */
export function SignOutButton({
  className,
  variant = "ghost",
  size,
  children,
}: {
  className?: string
  variant?: "ghost" | "outline"
  size?: "sm" | "default"
  children: ReactNode
}) {
  return (
    <form action={signOut} onSubmit={clearRuntimeCaches}>
      <Submit variant={variant} size={size} className={className}>
        {children}
      </Submit>
    </form>
  )
}

function Submit({
  className,
  variant,
  size,
  children,
}: {
  className?: string
  variant: "ghost" | "outline"
  size?: "sm" | "default"
  children: ReactNode
}) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" variant={variant} size={size} className={className} disabled={pending} aria-busy={pending}>
      {children}
    </Button>
  )
}
