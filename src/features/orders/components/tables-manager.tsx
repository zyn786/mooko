"use client"

import { useOptimistic, useState, useTransition } from "react"
import Link from "next/link"
import { Loader2Icon, MoreHorizontalIcon, PlusIcon, PrinterIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { CopyButton } from "@/components/copy-button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import type { OrderTable } from "@/lib/engines/order"
import { createTableAction, deleteTableAction, updateTableAction } from "../actions"

export type TableRow = OrderTable & { url: string }

/** One branch's tables: add, rename, switch on or off, new tag, delete (V2, M8). */
export function BranchTables({
  restaurantId,
  branchId,
  branchName,
  tables,
  full,
}: {
  restaurantId: string
  branchId: string
  branchName: string
  tables: TableRow[]
  /** The plan's table limit is reached (switched-off tables don't count). */
  full: boolean
}) {
  const [label, setLabel] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function add(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const result = await createTableAction({ restaurantId, branchId, label })
      if (!result.ok) {
        setError(result.fieldErrors?.label ?? result.error)
        return
      }
      setLabel("")
      toast.success(result.message ?? "Table added.")
    })
  }

  const on = tables.filter((t) => t.active).length
  return (
    <section aria-labelledby={`branch-${branchId}`} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`branch-${branchId}`} className="font-heading text-lg font-bold">
            {branchName}
          </h2>
          <p className="text-sm text-muted-foreground">
            {tables.length === 0
              ? "No tables yet"
              : `${tables.length} ${tables.length === 1 ? "table" : "tables"} · ${on} taking orders`}
          </p>
        </div>
        {tables.some((t) => t.active) ? (
          <Button asChild variant="outline" className="h-11 bg-white">
            <Link href={`/dashboard/orders/tables/print?branch=${branchId}`}>
              <PrinterIcon aria-hidden /> Print tags
            </Link>
          </Button>
        ) : null}
      </div>
      <form onSubmit={add} className="space-y-1.5 rounded-2xl border bg-white p-4" noValidate>
        <Label htmlFor={`new-table-${branchId}`}>Add a table</Label>
        <div className="flex max-w-xl gap-2">
          <Input
            id={`new-table-${branchId}`}
            value={label}
            maxLength={40}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="E.g. Table 4 or Terrace 2"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `new-table-${branchId}-error` : undefined}
            className="h-12 min-w-0 flex-1"
            disabled={full}
          />
          <Button type="submit" className="h-12" disabled={pending || full || !label.trim()}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <PlusIcon aria-hidden />}
            Add
          </Button>
        </div>
        <FormError id={`new-table-${branchId}-error`} message={error} />
      </form>
      {tables.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tables.map((t) => (
            <TableItem key={t.id} restaurantId={restaurantId} table={t} full={full} />
          ))}
        </ul>
      ) : null}
    </section>
  )
}

function TableItem({ restaurantId, table, full }: { restaurantId: string; table: TableRow; full: boolean }) {
  const [pending, startTransition] = useTransition()
  const [active, setActive] = useOptimistic(table.active)
  const [dialog, setDialog] = useState<"rename" | "tag" | "delete" | null>(null)
  const [label, setLabel] = useState(table.label)

  function run(input: { label?: string; active?: boolean; newTag?: boolean }) {
    startTransition(async () => {
      if (input.active !== undefined) setActive(input.active)
      const result = await updateTableAction({ restaurantId, tableId: table.id, ...input })
      if (!result.ok) toast.error(result.fieldErrors?.label ?? result.error)
      else {
        toast.success(result.message ?? "Saved.")
        setDialog(null)
      }
    })
  }

  return (
    <li
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-2xl border bg-white p-4",
        !active && "bg-muted/40",
      )}
    >
      <div className="min-w-0">
        <p className="truncate font-heading text-base font-semibold">{table.label}</p>
        <p className="mt-1 flex flex-wrap gap-1.5 text-xs font-medium">
          <span
            className={cn("rounded-full px-2 py-0.5", active ? "bg-brand-black text-white" : "bg-muted text-muted-foreground")}
          >
            {active ? "Taking orders" : "Off"}
          </span>
          {table.openOrders ? (
            <span className="rounded-full bg-brand-lime px-2 py-0.5 text-brand-black">
              {table.openOrders} open {table.openOrders === 1 ? "order" : "orders"}
            </span>
          ) : null}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <Switch
          checked={active}
          disabled={pending || (!active && full)}
          onCheckedChange={(on) => run({ active: on })}
          aria-label={`${table.label} takes orders`}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-11" aria-label={`More for ${table.label}`}>
              <MoreHorizontalIcon aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setDialog("rename")}>Rename</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setDialog("tag")}>New tag</DropdownMenuItem>
            {!table.hasOrders ? (
              <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
                Delete
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <p className="col-span-2 -mb-2 flex min-w-0 items-center gap-1 border-t pt-1 text-sm text-muted-foreground">
        <span className="truncate font-mono">/o/{table.tagCode}</span>
        <CopyButton iconOnly value={table.url} label={`Copy the link for ${table.label}`} className="size-11 shrink-0" />
      </p>

      <Dialog open={dialog === "rename"} onOpenChange={(o) => setDialog(o ? "rename" : null)}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              run({ label })
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>Rename table</DialogTitle>
              <DialogDescription>Guests and staff see this name on orders.</DialogDescription>
            </DialogHeader>
            <Input
              value={label}
              maxLength={40}
              onChange={(e) => setLabel(e.target.value)}
              aria-label="Table name"
              className="h-12"
            />
            <DialogFooter>
              <Button type="submit" className="h-11" disabled={pending || !label.trim() || label.trim() === table.label}>
                {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={dialog === "tag" || dialog === "delete"} onOpenChange={(o) => !o && setDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{dialog === "delete" ? `Delete ${table.label}?` : `New tag for ${table.label}?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {dialog === "delete"
                ? "Its QR code stops working. This can't be undone."
                : "Use this if a sticker was copied or taken. The old QR code and link stop working, so print the new tag."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Keep</AlertDialogCancel>
            <AlertDialogAction
              className="h-11"
              disabled={pending}
              onClick={(e) => {
                e.preventDefault()
                if (dialog === "tag") run({ newTag: true })
                else
                  startTransition(async () => {
                    const result = await deleteTableAction({ restaurantId, tableId: table.id })
                    if (!result.ok) toast.error(result.error)
                    else {
                      toast.success(result.message ?? "Table deleted.")
                      setDialog(null)
                    }
                  })
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {dialog === "delete" ? "Delete" : "Make new tag"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}
