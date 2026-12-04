import { cn } from "@/lib/utils";

import { TRADE_DOMESTIC } from "@/lib/deals";

const BASE_NODES = ["Farmer", "Processor", "Inspector", "Buyer"] as const;

export function SupplyChainStrip({
  status,
  tradeType = 1,
  compact = false,
}: {
  status: number;
  tradeType?: number;
  compact?: boolean;
}) {
  const nodes = [
    BASE_NODES[0],
    BASE_NODES[1],
    BASE_NODES[2],
    tradeType === TRADE_DOMESTIC ? "Factory" : "Port",
    BASE_NODES[3],
  ];
  const current = status >= 4 ? nodes.length : status;

  return (
    <ol className={cn("flex items-start", compact ? "gap-1" : "gap-2")}>
      {nodes.map((label, index) => {
        const complete = index < current || status >= 4;
        const active = status < 4 && index === current;
        return (
          <li key={label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full items-center">
              {index > 0 ? <span className={cn("h-px flex-1", complete || active ? "bg-primary" : "bg-border")} /> : <span className="flex-1" />}
              <span
                className={cn(
                  "h-3 w-3 shrink-0 rounded-full border-2",
                  complete && "border-primary bg-primary",
                  active && "border-primary bg-background",
                  !complete && !active && "border-border bg-background"
                )}
              />
              {index < nodes.length - 1 ? (
                <span className={cn("h-px flex-1", complete && index + 1 < current ? "bg-primary" : "bg-border")} />
              ) : (
                <span className="flex-1" />
              )}
            </div>
            <span className={cn("text-center text-[10px] leading-tight", complete || active ? "text-foreground" : "text-muted-foreground")}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
