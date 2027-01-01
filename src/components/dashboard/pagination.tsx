import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Previous · Page n of m · Next, under a numbered list. Nothing when everything fits on one page. */
export function Pagination({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (page: number) => string }) {
  if (pages <= 1) return null
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-2">
      {page > 1 ? (
        <Button asChild variant="outline" className="h-11 bg-white">
          <Link href={hrefFor(page - 1)}>
            <ChevronLeftIcon aria-hidden /> Previous
          </Link>
        </Button>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Button asChild variant="outline" className="h-11 bg-white">
          <Link href={hrefFor(page + 1)}>
            Next <ChevronRightIcon aria-hidden />
          </Link>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  )
}
