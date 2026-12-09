import { LeafIcon, SparklesIcon } from "lucide-react"
import { cn } from "cn"
import { TAG_LABEL, TAG_SHORT, type MenuTag } from "../tags"

/** Lucide has no chili: a small one in the same style (24 grid, 2px stroke, round caps). */
function ChiliIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M17 9c-.5 6-6 11.5-14 12 3-2.5 5.5-6 6.5-10.5C10.2 7.6 12.5 6.5 15 7" />
      <path d="M15 7c.2-2 1.4-3.6 3.5-4.5" />
      <path d="M15 7c1.7.2 3 1 4 2.5" />
    </svg>
  )
}

const STYLE: Record<MenuTag, { icon: (p: { className?: string }) => React.ReactNode; className: string }> = {
  veg: { icon: LeafIcon, className: "bg-emerald-50 text-emerald-800" },
  spicy: { icon: ChiliIcon, className: "bg-red-50 text-red-700" },
  new: { icon: SparklesIcon, className: "bg-brand-lime text-brand-black" },
}

/** Small pills for an item's tags (menu cards, item sheet, editor rows). */
export function TagPills({ tags, long = false, className }: { tags: MenuTag[]; long?: boolean; className?: string }) {
  if (!tags.length) return null
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      {tags.map((tag) => {
        const { icon: Icon, className: tone } = STYLE[tag]
        return (
          <span
            key={tag}
            className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", tone)}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden />
            {long ? TAG_LABEL[tag] : TAG_SHORT[tag]}
          </span>
        )
      })}
    </span>
  )
}

export { ChiliIcon }
