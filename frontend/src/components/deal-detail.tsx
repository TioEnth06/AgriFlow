"use client";

import { useState } from "react";
import Link from "next/link";
import { InvestWidget } from "@/components/invest-widget";
import { MilestoneTracker } from "@/components/milestone-tracker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataNotice } from "@/components/data-notice";
import { useDeals } from "@/hooks/use-deals";
import {
  TRADE_DOMESTIC,
  cardStatusPill,
  offtakeTypeLabel,
  tradeTypeBadgeLabel,
} from "@/lib/deals";
import { ipfsUrl } from "@/lib/format";

export function DealDetail({ id }: { id: string }) {
  const dealId = Number(id);
  const { deals, isLoading, reason, mode } = useDeals();
  const [copied, setCopied] = useState(false);
  const deal = Number.isInteger(dealId) ? deals.find((item) => item.id === dealId) : undefined;

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading deal…</p>;

  if (!deal) {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">Deal not found</h1>
        <Button variant="outline" asChild>
          <Link href="/app">Back to marketplace</Link>
        </Button>
      </div>
    );
  }

  const documentHref = ipfsUrl(deal.ipfsDocHash);
  const tradeVariant = deal.tradeType === TRADE_DOMESTIC ? "domestic" : "export";

  async function copyHash() {
    if (!deal?.ipfsDocHash) return;
    try {
      await navigator.clipboard.writeText(deal.ipfsDocHash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/app" className="text-sm text-muted-foreground hover:text-foreground">
          Marketplace
        </Link>
        <div className="flex flex-wrap gap-2">
          <Badge variant={tradeVariant}>{tradeTypeBadgeLabel(deal.tradeType)}</Badge>
          <Badge variant="outline">{cardStatusPill(deal.status)}</Badge>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{deal.name}</h1>
      </div>

      <DataNotice reason={mode === "mock" ? reason : null} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Deal metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <MetaRow label="Commodity" value={deal.commodity} />
              <MetaRow label="Buyer Offtake Type" value={offtakeTypeLabel(deal.tradeType)} />
              <MetaRow label="Cycle Duration" value={`${deal.durationDays} days`} />
              <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-muted-foreground">
                Curated & managed end-to-end by AgriFlow Operations.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Supply chain tracker</CardTitle>
            </CardHeader>
            <CardContent>
              <MilestoneTracker status={deal.status} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Onchain document proof</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {deal.ipfsDocHash ? (
                <>
                  <p className="break-all font-mono text-sm">Doc Ref: {deal.ipfsDocHash}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={copyHash}>
                      {copied ? "Copied" : "Copy"}
                    </Button>
                    {documentHref ? (
                      <Button variant="outline" size="sm" asChild>
                        <a href={documentHref} target="_blank" rel="noreferrer">
                          Open proof
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No document hash has been attached yet.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <InvestWidget deal={deal} />
        </div>
      </div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium sm:text-right">{value}</dd>
    </div>
  );
}
