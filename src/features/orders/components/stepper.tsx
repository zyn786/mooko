import { MinusIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { MAX_QTY } from "@/lib/engines/order/core"

/** − n +. With `min` 0 the last step down removes the line and shows a bin. */
export function Stepper({ value, label, onChange, min }: { value: number; label: string; onChange: (n: number) => void; min: 0 | 1 }) {
  const removes = value === 1 && min === 0
  const button = "pressable grid size-11 place-items-center rounded-full disabled:opacity-40"
  return (
    <div className="flex shrink-0 items-center rounded-full bg-muted" role="group" aria-label={`Quantity of ${label}`}>
      <button
        type="button"
        className={button}
        aria-label={removes ? `Remove ${label}` : `One less ${label}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        {removes ? <Trash2Icon className="size-4" aria-hidden /> : <MinusIcon className="size-4" aria-hidden />}
      </button>
      <span className="w-6 text-center text-[15px] font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={button}
        aria-label={`One more ${label}`}
        disabled={value >= MAX_QTY}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon className="size-4" aria-hidden />
      </button>
    </div>
  )
}
