import Link from "next/link"
import { ArrowUpRightIcon } from "lucide-react"
import { appUrl } from "@/config/env"
import { CopyIconButton } from "./copy-icon-button"

/** Live status + open the guest page + copy its link, as one control group. Only rendered when the page is live. */
export function ViewPublicPage({ slug }: { slug: string }) {
  const url = `${appUrl}/b/${slug}`
  return (
    <div className="inline-flex h-11 items-stretch overflow-hidden rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.08]">
      <Link
        href={`/b/${slug}`}
        target="_blank"
        rel="noopener"
        className="pressable group inline-flex items-center gap-2 pr-3 pl-4 text-sm font-semibold hover:bg-muted"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime px-2 py-0.5 text-xs font-bold text-brand-black">
          <span aria-hidden className="size-1.5 rounded-full bg-brand-black" />
          Live
        </span>
        View public page
        <ArrowUpRightIcon
          className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
          aria-hidden
        />
        <span className="sr-only"> (opens in a new tab)</span>
      </Link>
      <span aria-hidden className="my-2.5 w-px bg-border" />
      <CopyIconButton value={url} label="Copy page link" />
    </div>
  )
}
