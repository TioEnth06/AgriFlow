"use client";

import { useMemo, useState } from "react";
import { DealCard } from "@/components/deal-card";
import { DataNotice } from "@/components/data-notice";
import { Badge } from "@/components/ui/badge";
import { useDeals } from "@/hooks/use-deals";
import { TRADE_DOMESTIC, TRADE_EXPORT } from "@/lib/deals";
import { formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

const BACKING = "Backed by Verified Domestic & Export Purchase Orders (GRN / BL)";

const FILTERS = [
  { id: "all", label: "All Pools" },
  { id: "domestic", label: "Domestic Offtake (GRN)" },
  { id: "export", label: "Export Trade (FOB/BL)" },
  { id: "settled", label: "Settled" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

const HOW_IT_WORKS = [
  {
    title: "Pool Funded",
    description: "Liquidity providers lock Mock USDC into a short-cycle commodity pool.",
  },
  {
    title: "Cash to Farmers",
    description: "The operator records the local off-ramp that pays suppliers for the raw lot.",
  },
  {
    title: "Processing & QC",
    description: "The lot is processed and checked against the domestic or export purchase order.",
  },
  {
    title: "Delivery Verification & Settlement",
    description:
      "Upon processing (7–21 days) and verified Proof of Delivery (Goods Receipt Note for domestic factories or Bill of Lading for exports), buyer funds settle the pool, returning principal + fixed yield to LPs.",
  },
];

export function Marketplace() {
  const { deals, mode, reason, isLoading, isError, totalVolume } = useDeals();
  const [filter, setFilter] = useState<FilterId>("all");

  const filtered = useMemo(() => {
    return deals.filter((deal) => {
      if (filter === "domestic") return deal.tradeType === TRADE_DOMESTIC;
      if (filter === "export") return deal.tradeType === TRADE_EXPORT;
      if (filter === "settled") return deal.status === 4;
      return true;
    });
  }, [deals, filter]);

  const activePools = deals.filter((deal) => deal.status !== 4).length;
  const averageCycle =
    mode === "mock"
      ? 14
      : deals.length === 0
        ? null
        : Math.round(deals.reduce((sum, deal) => sum + deal.durationDays, 0) / deals.length);

  const volumeLabel = mode === "mock" ? "$1.2M+" : formatUsd(totalVolume);

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <h1 className="text-balance text-3xl font-semibold tracking-tight">Trade Finance Marketplace</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Short-cycle commodity pools. Deposit Mock USDC, then claim principal and yield after buyer settlement.
        </p>
        <p className="max-w-2xl text-sm font-medium text-foreground">{BACKING}</p>
      </div>

      <section className="space-y-3">
        <Badge variant="success">{BACKING}</Badge>
        <div className="grid gap-3 sm:grid-cols-3">
          <Metric label="Total historical trade volume" value={volumeLabel} />
          <Metric label="Average cycle time" value={averageCycle === null ? "—" : `${averageCycle} days`} />
          <Metric label="Active pools" value={String(activePools)} />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">How it works</h2>
        <ol className="grid gap-3 md:grid-cols-2">
          {HOW_IT_WORKS.map((step, index) => (
            <li key={step.title} className="rounded-lg border border-border bg-card px-4 py-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Step {index + 1}</p>
              <p className="mt-1 font-medium">{step.title}</p>
              <p className="mt-2 text-sm text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <DataNotice reason={reason} />

      {isError ? (
        <p className="text-sm text-destructive">Could not read deals from the vault. Check the network and contract address.</p>
      ) : null}

      <div
        role="tablist"
        aria-label="Pool filters"
        className="flex w-full flex-wrap gap-1 rounded-lg border border-border bg-muted/40 p-1"
      >
        {FILTERS.map((item) => {
          const selected = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={cn(
                "min-h-10 cursor-pointer rounded-md px-3 py-2 text-sm font-medium transition-colors duration-200",
                selected
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
              )}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading pools…</p>
      ) : filtered.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          No trade pools match this filter.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
