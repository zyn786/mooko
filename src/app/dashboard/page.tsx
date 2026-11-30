import Link from "next/link"
import { Suspense } from "react"
import { CheckCircle2Icon, CircleIcon } from "lucide-react"
import {
  ForbiddenState,
  NoRestaurantState,
  PageHeader,
  PageSkeleton,
} from "@/components/dashboard/page-states"
import { ViewPublicPage } from "@/components/dashboard/view-public-page"
import { hasAnyHours, parseOpeningHours } from "@/features/public-page/hours"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant, type RestaurantStatus } from "@/features/restaurants/queries"

export default function DashboardOverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  )
}

const STATUS: Record<RestaurantStatus, { label: string; body: string }> = {
  pending: {
    label: "Pending approval",
    body: "Finish your profile. Your page goes live once Mooko approves the restaurant and you publish it.",
  },
  active: { label: "Approved", body: "Your restaurant is approved." },
  suspended: { label: "Suspended", body: "Your public page is offline. Contact Mooko support." },
  archived: { label: "Archived", body: "This restaurant is archived." },
}

async function Overview() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") {
    return (
      <>
        <PageHeader title="Welcome to Mooko" />
        <NoRestaurantState isAdmin={access.ctx.isAdmin} />
      </>
    )
  }
  if (access.kind === "forbidden") return <ForbiddenState />

  const restaurant = await getRestaurant(access.active.restaurant.id)
  if (!restaurant) return <ForbiddenState />

  const steps = [
    { done: Boolean(restaurant.logo_url), label: "Upload your logo" },
    { done: Boolean(restaurant.cover_url), label: "Add a cover photo" },
    { done: Boolean(restaurant.description), label: "Write a short description" },
    { done: Boolean(restaurant.phone || restaurant.email), label: "Add contact details" },
    { done: Boolean(restaurant.address), label: "Add your address" },
    { done: hasAnyHours(parseOpeningHours(restaurant.opening_hours)), label: "Set opening hours" },
    { done: Boolean(restaurant.google_review_url), label: "Add your Google review link" },
    { done: restaurant.is_published, label: "Publish your profile" },
  ]
  const completed = steps.filter((s) => s.done).length
  const live = restaurant.status === "active" && restaurant.is_published
  const status = STATUS[restaurant.status]

  return (
    <>
      <PageHeader
        title={restaurant.name}
        description={live ? "Your public page is live." : status.body}
        actions={live ? <ViewPublicPage slug={restaurant.slug} /> : null}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-3">
              <span>Set up your profile</span>
              <span className="text-sm font-medium text-muted-foreground">
                {completed}/{steps.length}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className="mb-5 h-2 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={steps.length}
              aria-valuenow={completed}
              aria-label="Profile setup progress"
            >
              <div
                className="h-full rounded-full bg-brand-lime-strong transition-[width]"
                style={{ width: `${(completed / steps.length) * 100}%` }}
              />
            </div>
            <ul className="space-y-1">
              {steps.map((step) => (
                <li key={step.label}>
                  <Link
                    href="/dashboard/profile"
                    className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm hover:bg-muted"
                  >
                    {step.done ? (
                      <CheckCircle2Icon className="size-5 text-success" aria-hidden />
                    ) : (
                      <CircleIcon className="size-5 text-muted-foreground" aria-hidden />
                    )}
                    <span className={step.done ? "text-muted-foreground line-through" : ""}>{step.label}</span>
                    <span className="sr-only">{step.done ? "(done)" : "(to do)"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Account</span>
              <Badge variant={restaurant.status === "active" ? "default" : "outline"}>{status.label}</Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Public page</span>
              <Badge variant={live ? "default" : "outline"}>{live ? "Live" : "Offline"}</Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Your role</span>
              <span className="font-medium capitalize">{access.active.role}</span>
            </div>
            <div className="border-t pt-3">
              <p className="text-muted-foreground">Web address</p>
              <p className="mt-1 font-medium break-all">mooko.app/b/{restaurant.slug}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
