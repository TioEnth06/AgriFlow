import type { Deal } from "@/lib/deals";
import { cn } from "@/lib/utils";

export function CashTimeline({ deal }: { deal: Deal }) {
  const midpoint = Math.max(2, Math.round(deal.durationDays / 2));
  const events = [
    { label: "Day 0", title: "LP deposits", done: deal.raisedAmount > 0n || deal.status > 0 },
    { label: "Funding close", title: "Cash paid to farmers", done: deal.status >= 1 },
    { label: `Day ${midpoint}`, title: "Processing and inspection", done: deal.status >= 2 },
    { label: `Day ${Math.max(midpoint + 1, deal.durationDays - 1)}`, title: "Proof of delivery verified", done: deal.status >= 3 },
    { label: `Day ${deal.durationDays}`, title: "Buyer settles", done: deal.status >= 4 },
  ];

  return (
    <ol className="space-y-3">
      {events.map((event) => (
        <li key={event.title} className="grid grid-cols-[5.5rem_1fr] items-start gap-3">
          <span className="pt-0.5 font-mono text-xs text-muted-foreground">{event.label}</span>
          <span className="flex items-center gap-2 text-sm">
            <span className={cn("h-2.5 w-2.5 rounded-full", event.done ? "bg-primary" : "bg-border")} />
            <span className={event.done ? "text-foreground" : "text-muted-foreground"}>{event.title}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
