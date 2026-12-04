"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CommodityArt } from "@/components/commodity-art";
import { InvestDialog } from "@/components/invest-dialog";
import { usePersona } from "@/components/persona-provider";
import { PoolSplit } from "@/components/pool-split";
import { SupplyChainStrip } from "@/components/supply-chain-strip";
import { farmCashNote, statusLabel, tradeTypeLabel, type Deal } from "@/lib/deals";
import { formatYield } from "@/lib/format";

export function DealCard({ deal }: { deal: Deal }) {
  const [open, setOpen] = useState(false);
  const { persona } = usePersona();
  const funding = deal.status === 0;
  const farmCash = farmCashNote(deal.status);

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CommodityArt commodity={deal.commodity} className="h-24 rounded-none" />
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{deal.commodity}</p>
          <Badge variant="outline">{statusLabel(deal.status)}</Badge>
        </div>
        <CardTitle>{deal.name}</CardTitle>
        <Badge variant="success" className="mt-2 w-fit">
          {tradeTypeLabel(deal.tradeType)}
        </Badge>
      </CardHeader>
      <CardContent className="mt-auto flex flex-1 flex-col gap-4">
        <SupplyChainStrip status={deal.status} tradeType={deal.tradeType} compact />
        <PoolSplit deal={deal} />

        <div className="rounded-md border border-border bg-muted/40 px-3 py-2">
          <p className="text-xs text-muted-foreground">Fixed return</p>
          <p className="font-mono text-lg font-semibold">
            {formatYield(deal.yieldBps)} <span className="text-sm font-normal text-muted-foreground">in {deal.durationDays} days</span>
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          {farmCash.label}
          {deal.ipfsDocHash ? " · Offtake proof on file" : ""}
        </p>

        <div className="mt-auto flex gap-2">
          {persona.id === "lp" ? (
            <Button
              className="flex-1"
              variant={funding ? "default" : "secondary"}
              disabled={!funding}
              onClick={() => setOpen(true)}
            >
              {funding ? "Invest" : deal.status === 4 ? "Settled" : "Funding closed"}
            </Button>
          ) : (
            <Button className="flex-1" variant="outline" asChild>
              <Link href="/admin">Operator desk</Link>
            </Button>
          )}
          <Button variant="outline" className="flex-1" asChild>
            <Link href={`/deal/${deal.id}`}>Details</Link>
          </Button>
        </div>
      </CardContent>
      {persona.id === "lp" && funding ? <InvestDialog deal={deal} open={open} onOpenChange={setOpen} /> : null}
    </Card>
  );
}
