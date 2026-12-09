import Link from "next/link"
import type { ReactNode } from "react"
import { LockIcon, StoreIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

/** Large title: 32px extrabold below 1024px (iOS large-title feel), today's 30px bold on desktop. */
export const PAGE_TITLE =
  "text-[2rem] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance lg:text-3xl lg:leading-tight lg:font-bold lg:tracking-tight"

export function PageHeader({
  title,
  description,
  actions,
  compact = false,
  actionsClassName,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
  /** Extra classes for the actions wrapper (default layout only). */
  actionsClassName?: string
  /**
   * Phones (below sm): title and actions on one row (the title truncates), description under
   * them. From sm up it's the same as the default header.
   */
  compact?: boolean
}) {
  if (compact) {
    return (
      <div className="rise mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:mb-8 sm:flex sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0 max-sm:contents">
          <h1
            className={cn(
              PAGE_TITLE,
              "col-start-1 row-start-1 min-w-0 max-sm:truncate max-sm:text-2xl max-sm:leading-[1.15]",
            )}
          >
            {title}
          </h1>
          {description ? (
            <p className="col-span-2 row-start-2 text-sm text-muted-foreground sm:mt-1 sm:text-base">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="col-start-2 row-start-1 flex gap-2 sm:flex-wrap">{actions}</div> : null}
      </div>
    )
  }
  return (
    <div className="rise mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className={PAGE_TITLE}>{title}</h1>
        {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className={cn("flex flex-wrap gap-2", actionsClassName)}>{actions}</div> : null}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  compactOnPhone = false,
}: {
  icon: ReactNode
  title: string
  body: ReactNode
  action?: ReactNode
  /** Phones (below sm): tighter padding and the guest-menu type scale. Unchanged from sm up. */
  compactOnPhone?: boolean
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-white px-6 py-12 text-center",
        compactOnPhone && "max-sm:gap-2.5 max-sm:px-4 max-sm:py-8",
      )}
    >
      <span className="grid size-12 place-items-center rounded-full bg-muted">{icon}</span>
      <p className={cn("font-heading font-semibold", compactOnPhone && "max-sm:text-[1.0625rem]")}>{title}</p>
      <p className={cn("max-w-sm text-sm text-muted-foreground", compactOnPhone && "max-sm:text-[13px]")}>{body}</p>
      {action}
    </div>
  )
}

export function NoRestaurantState({ isAdmin }: { isAdmin: boolean }) {
  return (
    <EmptyState
      icon={<StoreIcon className="size-5" aria-hidden />}
      title="No restaurant linked yet"
      body="Register your restaurant to get started, or wait for an invitation from your team."
      action={
        isAdmin ? (
          <Button asChild>
            <Link href="/super-admin">Open Super Admin</Link>
          </Button>
        ) : (
          <Button asChild>
            <Link href="/onboarding">Register your restaurant</Link>
          </Button>
        )
      }
    />
  )
}

export function ForbiddenState() {
  return (
    <EmptyState
      icon={<LockIcon className="size-5" aria-hidden />}
      title="You don't have access to this page"
      body="Ask the restaurant owner if you need access."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      }
    />
  )
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}
