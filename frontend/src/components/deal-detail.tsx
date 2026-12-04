"use client";

import { useState } from "react";
import Link from "next/link";
import { CashTimeline } from "@/components/cash-timeline";
import { CommodityArt } from "@/components/commodity-art";
import { InvestDialog } from "@/components/invest-dialog";
import { MilestoneTracker } from "@/components/milestone-tracker";
import { usePersona } from "@/components/persona-provider";
import { PoolSplit } from "@/components/pool-split";
import { SupplyChainStrip } from "@/components/supply-chain-strip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataNotice } from "@/components/data-notice";
import { useDeals } from "@/hooks/use-deals";
import { statusLabel, tradeTypeLabel } from "@/lib/deals";
import { formatDate, formatYield, ipfsUrl } from "@/lib/format";

export function DealDetail({ id }: { id: string }) {
  const dealId = Number(id);
  const { deals, isLoading, reason, mode } = useDeals();
  const { persona } = usePersona();
  const [open, setOpen] = useState(false);
  const deal = Number.isInteger(dealId) ? deals.find((item) => item.id === dealId) : undefined;

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading deal…</p>;

  if (!deal) {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">Deal not found</h1>
        <Button variant="outline" asChild>
          <Link href="/">Back to marketplace</Link>
        </Button>
      </div>
    );
  }

  const documentHref = ipfsUrl(deal.ipfsDocHash);
  const funding = deal.status === 0 && persona.id === "lp";
  const farmNote =
    deal.status >= 1
      ? "Farm cash is recorded. The pool has left funding."
      : "Farm cash is recorded when the operator closes funding and pays suppliers.";

  return (
    <div className="space-y-6">
      <CommodityArt commodity={deal.commodity} className="h-28" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
            Marketplace
          </Link>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{deal.commodity}</p>
          <h1 className="text-3xl font-semibold tracking-tight">{deal.name}</h1>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{statusLabel(deal.status)}</Badge>
            <Badge variant="success">{tradeTypeLabel(deal.tradeType)}</Badge>
          </div>
        </div>
        {funding ? <Button onClick={() => setOpen(true)}>Invest</Button> : null}
      </div>

      <DataNotice reason={mode === "mock" ? reason : null} />
      <div className="space-y-2 rounded-md border border-border bg-muted/50 px-4 py-3 text-sm">
        <p>{farmNote}</p>
        <p className="text-muted-foreground">
          The buyer’s offtake covers principal plus yield. The operator wallet deposits that settlement.
        </p>
        {documentHref ? (
          <a className="font-medium text-primary underline-offset-4 hover:underline" href={documentHref} target="_blank" rel="noreferrer">
            Offtake and inspection proof
          </a>
        ) : (
          <p className="text-muted-foreground">No document hash has been attached yet.</p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Physical path</CardTitle>
        </CardHeader>
        <CardContent>
          <SupplyChainStrip status={deal.status} tradeType={deal.tradeType} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Supply chain</CardTitle>
          </CardHeader>
          <CardContent>
            <MilestoneTracker status={deal.status} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pool terms</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PoolSplit deal={deal} />
            <CashTimeline deal={deal} />
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Fixed return</dt>
                <dd className="font-mono text-base font-semibold">{formatYield(deal.yieldBps)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Cycle</dt>
                <dd className="font-mono text-base font-semibold">{deal.durationDays} days</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Opened</dt>
                <dd>{formatDate(deal.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Document</dt>
                <dd className="truncate font-mono text-xs">{deal.ipfsDocHash || "—"}</dd>
              </div>
            </dl>
            {documentHref ? (
              <Button variant="outline" asChild>
                <a href={documentHref} target="_blank" rel="noreferrer">
                  View offtake PO and inspection hash
                </a>
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">No document hash has been attached yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {funding ? <InvestDialog deal={deal} open={open} onOpenChange={setOpen} /> : null}
    </div>
  );
}
