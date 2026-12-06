"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CommodityArt } from "@/components/commodity-art";
import {
  TRADE_DOMESTIC,
  cardStatusPill,
  tradeTypeBadgeLabel,
  type Deal,
} from "@/lib/deals";
import { formatUsdc, formatYield, progressPercent } from "@/lib/format";

export function DealCard({ deal }: { deal: Deal }) {
  const fundedPct = progressPercent(deal.raisedAmount, deal.targetAmount);
  const tradeVariant = deal.tradeType === TRADE_DOMESTIC ? "domestic" : "export";

  return (
    <Card className="flex h-full flex-col overflow-hidden transition-shadow duration-200 hover:shadow-md">
      <CommodityArt commodity={deal.commodity} className="h-24 rounded-none" />
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={tradeVariant}>{tradeTypeBadgeLabel(deal.tradeType)}</Badge>
          <Badge variant="outline">{cardStatusPill(deal.status)}</Badge>
        </div>
        <CardTitle className="text-lg leading-snug">{deal.name}</CardTitle>
        <p className="text-sm text-muted-foreground">{deal.commodity}</p>
      </CardHeader>
      <CardContent className="mt-auto flex flex-1 flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Cycle Duration</p>
            <p className="font-medium">{deal.durationDays} Days</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Fixed Yield</p>
            <p className="font-mono font-medium">{formatYield(deal.yieldBps)} Net Yield</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Funding Progress</span>
            <span className="font-mono text-foreground">{fundedPct.toFixed(0)}% Funded</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${fundedPct}% funded`}>
            <div className="h-full bg-primary" style={{ width: `${fundedPct}%` }} />
          </div>
          <p className="font-mono text-sm">
            ${formatUsdc(deal.raisedAmount, 0)} / ${formatUsdc(deal.targetAmount, 0)} USDC
          </p>
        </div>

        <Button className="mt-auto w-full" asChild>
          <Link href={`/deal/${deal.id}`}>Inspect & Fund</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
