"use client";

import { DealCard } from "@/components/deal-card";
import { DataNotice } from "@/components/data-notice";
import { usePersona } from "@/components/persona-provider";
import { Badge } from "@/components/ui/badge";
import { useDeals } from "@/hooks/use-deals";
import { formatUsd } from "@/lib/format";

const BACKING = "Backed by Verified Domestic & Export Purchase Orders (GRN / BL)";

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
  const { persona } = usePersona();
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
        <p className="text-sm font-medium text-primary">
          {persona.name} · {persona.role}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{persona.headline}</h1>
        <p className="max-w-2xl text-muted-foreground">{persona.lede}</p>
        <p className="max-w-2xl text-sm font-medium text-foreground">{BACKING}</p>
        <p className="max-w-2xl text-sm text-muted-foreground">{persona.summary}</p>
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

      {isError ? <p className="text-sm text-destructive">Could not read deals from the vault. Check the network and contract address.</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading pools…</p>
      ) : deals.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          No trade pools yet. The operator can open one from the admin panel.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {deals.map((deal) => (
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
