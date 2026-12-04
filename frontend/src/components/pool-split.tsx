import type { Deal } from "@/lib/deals";
import { formatUsdc, yieldAmount } from "@/lib/format";

export function PoolSplit({ deal }: { deal: Deal }) {
  const base = deal.raisedAmount > 0n ? deal.raisedAmount : deal.targetAmount;
  const yieldPart = yieldAmount(base, deal.yieldBps);
  const total = base + yieldPart;
  const principalShare = total === 0n ? 0 : Number((base * 100n) / total);
  const raisedShare = deal.targetAmount === 0n ? 0 : Math.min(100, Number((deal.raisedAmount * 100n) / deal.targetAmount));

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-col gap-0.5 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <span>Raised</span>
          <span className="font-mono text-foreground">
            {formatUsdc(deal.raisedAmount, 0)} / {formatUsdc(deal.targetAmount, 0)}
          </span>
        </div>
        <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${raisedShare}% of target raised`}>
          <div className="bg-primary" style={{ width: `${raisedShare}%` }} />
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex flex-col gap-0.5 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <span>{deal.raisedAmount > 0n ? "Payout on amount raised" : "Payout if fully raised"}</span>
          <span className="font-mono text-foreground">{formatUsdc(total, 0)} USDC</span>
        </div>
        <div className="flex h-3 overflow-hidden rounded-full" role="img" aria-label="Principal and yield split">
          <div className="bg-primary" style={{ width: `${principalShare}%` }} />
          <div className="bg-amber-400" style={{ width: `${100 - principalShare}%` }} />
        </div>
        <div className="flex gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-primary" />
            Principal {formatUsdc(base, 0)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Yield {formatUsdc(yieldPart, 0)}
          </span>
        </div>
      </div>
    </div>
  );
}
