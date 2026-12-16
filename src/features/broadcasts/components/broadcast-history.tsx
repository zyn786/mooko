import { BellIcon, MailIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SEGMENT_TEXT } from "@/lib/engines/notification/broadcast-core";
import type { BroadcastItem } from "@/lib/engines/notification";
import { CancelBroadcastButton } from "./cancel-broadcast-button";

const STATUS: Record<BroadcastItem["status"], string> = {
  scheduled: "Scheduled",
  sending: "Sending",
  sent: "Sent",
  cancelled: "Cancelled",
  failed: "Not sent",
};

const REASON: Record<string, string> = {
  restaurant_not_active: "Your restaurant wasn't active.",
  segment_unavailable: "This group wasn't available.",
};

/** Owners' and managers' list of broadcasts with what happened to each (counts only). */
export function BroadcastHistory({
  items,
  timeZone,
  canCancel,
  now,
}: {
  items: BroadcastItem[];
  timeZone: string;
  canCancel: boolean;
  /** Request time: a scheduled broadcast whose time has come is already going out. */
  now: Date;
}) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });
  return (
    <ul className="space-y-3">
      {items.map(({ status: stored, ...b }) => {
        const status: BroadcastItem["status"] =
          stored === "scheduled" &&
          new Date(b.scheduledAt).getTime() <= now.getTime()
            ? "sending"
            : stored;
        return (
          <li key={b.id} className="space-y-3 rounded-2xl border bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold break-words">{b.title}</p>
                <p className="text-sm break-words text-muted-foreground">
                  {b.body}
                </p>
              </div>
              <Badge
                variant={
                  status === "scheduled" || status === "sending"
                    ? "default"
                    : "secondary"
                }
                className="shrink-0"
              >
                {STATUS[status]}
              </Badge>
            </div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>{SEGMENT_TEXT[b.segment]?.label ?? b.segment}</span>
              <span className="inline-flex items-center gap-1">
                {b.channels.includes("push") ? (
                  <BellIcon className="size-3.5" aria-label="Notification" />
                ) : null}
                {b.channels.includes("email") ? (
                  <MailIcon className="size-3.5" aria-label="Email" />
                ) : null}
              </span>
              <span>
                {status === "scheduled"
                  ? "For "
                  : status === "sent"
                    ? "Sent "
                    : ""}
                {fmt.format(
                  new Date(
                    b.finishedAt && status === "sent"
                      ? b.finishedAt
                      : b.scheduledAt,
                  ),
                )}
              </span>
              {b.createdBy ? <span>by {b.createdBy}</span> : null}
            </p>
            {status === "sending" || status === "sent" ? (
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[
                  ["Delivered", b.sent],
                  ["Skipped", b.skipped],
                  ["Failed", b.failed],
                ].map(([label, n]) => (
                  <div key={label} className="rounded-xl bg-muted px-2 py-2">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-heading text-lg font-semibold tabular-nums">
                      {n}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {status === "failed" && b.reason ? (
              <p className="text-sm text-muted-foreground">
                {REASON[b.reason] ?? b.reason}
              </p>
            ) : null}
            {status === "scheduled" && canCancel ? (
              <CancelBroadcastButton id={b.id} title={b.title} />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
