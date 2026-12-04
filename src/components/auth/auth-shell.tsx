import Link from "next/link"
import type { ReactNode } from "react"
import { Logo } from "@/components/brand/logo"

/** Centered, mobile-first frame for sign-in screens. */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <main className="safe-px safe-pt safe-pb flex min-h-dvh flex-col items-center justify-center py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="relative hit-target mb-12 inline-flex" aria-label="Mooko home">
          <Logo />
        </Link>
        <h1 className="text-h1 font-bold">{title}</h1>
        {description ? <p className="mt-2 text-muted-foreground">{description}</p> : null}
        <div className="mt-8">{children}</div>
        {footer ? <div className="mt-8 text-sm text-muted-foreground">{footer}</div> : null}
      </div>
    </main>
  )
}
