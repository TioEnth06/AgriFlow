"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAccount, usePublicClient, useSwitchChain, useWriteContract } from "wagmi";
import { arbitrumSepolia } from "wagmi/chains";
import { DataNotice } from "@/components/data-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDeals } from "@/hooks/use-deals";
import { agriTradeVaultAbi } from "@/lib/abi";
import { contractsReady, vaultAddress } from "@/lib/contracts";
import {
  TRADE_DOMESTIC,
  cardStatusPill,
  statusLabel,
  tradeTypeShortLabel,
  type Deal,
} from "@/lib/deals";
import { formatUsdc, formatYield, payoutFor, sepoliaTxUrl, txMessage, yieldAmount } from "@/lib/format";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: "active", label: "Active Positions" },
  { id: "claimable", label: "Ready to Claim" },
  { id: "claimed", label: "Claimed History" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

const CLAIM_HASH_PREFIX = "agriflow-claim-tx:";

function claimHashKey(address: string, dealId: number) {
  return `${CLAIM_HASH_PREFIX}${address.toLowerCase()}:${dealId}`;
}

function readClaimHash(address: string | undefined, dealId: number): string | null {
  if (!address || typeof window === "undefined") return null;
  return window.localStorage.getItem(claimHashKey(address, dealId));
}

function writeClaimHash(address: string, dealId: number, hash: string) {
  window.localStorage.setItem(claimHashKey(address, dealId), hash);
}

export function Portfolio({ poolsHref = "/app" }: { poolsHref?: string }) {
  const { address, isConnected } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { deals, mode, reason, isLoading, positionsLoading } = useDeals();
  const [filter, setFilter] = useState<FilterId>("active");

  const positions = useMemo(() => deals.filter((deal) => deal.userInvestment > 0n), [deals]);

  const kpis = useMemo(() => {
    let activePrincipal = 0n;
    let expectedYield = 0n;
    let readyToClaim = 0n;
    for (const deal of positions) {
      if (!deal.claimed) {
        activePrincipal += deal.userInvestment;
        expectedYield += yieldAmount(deal.userInvestment, deal.yieldBps);
      }
      if (deal.status === 4 && !deal.claimed) {
        readyToClaim += payoutFor(deal.userInvestment, deal.yieldBps);
      }
    }
    return { activePrincipal, expectedYield, readyToClaim };
  }, [positions]);

  const filtered = useMemo(() => {
    return positions.filter((deal) => {
      if (filter === "active") return !deal.claimed && deal.status !== 4;
      if (filter === "claimable") return deal.status === 4 && !deal.claimed;
      return deal.claimed;
    });
  }, [positions, filter]);

  if (!isConnected && mode === "live") {
    return (
      <div className="space-y-6">
        <Header />
        <Card>
          <CardHeader>
            <CardTitle>Connect Wallet to View Portfolio</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Connect on Arbitrum Sepolia to track deposits, supply-chain progress, and claimable yield.
            </p>
            <Button onClick={() => openConnectModal?.()}>Connect Wallet to View Portfolio</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header />
      <DataNotice reason={reason} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Total Active Principal" value={`$${formatUsdc(kpis.activePrincipal)} USDC`} />
        <Kpi label="Expected Accrued Yield" value={`+$${formatUsdc(kpis.expectedYield)} USDC`} />
        <Kpi label="Ready to Claim" value={`$${formatUsdc(kpis.readyToClaim)} USDC`} />
      </div>

      <div
        role="tablist"
        aria-label="Portfolio filters"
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

      {isLoading || (mode === "live" && positionsLoading) ? (
        <p className="text-sm text-muted-foreground">Loading positions…</p>
      ) : positions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 px-4 py-10 text-center">
            <p className="text-sm text-muted-foreground">No active positions yet</p>
            <Button asChild>
              <Link href={poolsHref}>Explore Trade Pools</Link>
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          No positions in this filter.
        </p>
      ) : (
        <div className="grid gap-4">
          {filtered.map((deal) => (
            <PositionCard key={deal.id} deal={deal} live={mode === "live"} address={address} />
          ))}
        </div>
      )}
    </div>
  );
}

function Header() {
  return (
    <div className="space-y-2">
      <h1 className="text-3xl font-semibold tracking-tight">Portfolio</h1>
      <p className="max-w-2xl text-muted-foreground">
        Track active trade finance positions, monitor physical milestones, and claim principal plus yield after settlement.
      </p>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 font-mono text-xl font-semibold tracking-tight sm:text-2xl">{value}</p>
    </div>
  );
}

function PositionCard({
  deal,
  live,
  address,
}: {
  deal: Deal;
  live: boolean;
  address?: `0x${string}`;
}) {
  const { isConnected, chainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [claimHash, setClaimHash] = useState<string | null>(() => readClaimHash(address, deal.id));

  const yieldDue = yieldAmount(deal.userInvestment, deal.yieldBps);
  const payout = payoutFor(deal.userInvestment, deal.yieldBps);
  const canClaim = deal.status === 4 && !deal.claimed;
  const liveClaim = live && isConnected && chainId === arbitrumSepolia.id && contractsReady && vaultAddress;
  const tradeVariant = deal.tradeType === TRADE_DOMESTIC ? "domestic" : "export";

  async function claim() {
    if (!vaultAddress || !publicClient || !address) return;
    setPending(true);
    try {
      const hash = await writeContractAsync({
        address: vaultAddress,
        abi: agriTradeVaultAbi,
        functionName: "claim",
        args: [BigInt(deal.id)],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      writeClaimHash(address, deal.id, hash);
      setClaimHash(hash);
      await queryClient.invalidateQueries();
      toast.success("Principal and yield claimed", {
        action: { label: "View tx", onClick: () => window.open(sepoliaTxUrl(hash), "_blank") },
      });
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Badge variant={tradeVariant}>{tradeTypeShortLabel(deal.tradeType)}</Badge>
            <Badge variant="outline">{cardStatusPill(deal.status)}</Badge>
          </div>
          <CardTitle className="text-lg">
            <Link href={`/deal/${deal.id}`} className="hover:underline">
              {deal.name}
            </Link>
          </CardTitle>
          <p className="text-sm text-muted-foreground">{deal.commodity}</p>
        </div>
        <Badge variant="secondary" title={statusLabel(deal.status)}>
          {statusLabel(deal.status)}
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <div>
          <p className="text-xs text-muted-foreground">Deposited Principal</p>
          <p className="font-mono text-lg">{formatUsdc(deal.userInvestment)} USDC</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Fixed Yield</p>
          <p className="font-mono text-lg">{formatYield(deal.yieldBps)}</p>
          <p className="text-xs text-muted-foreground">+{formatUsdc(yieldDue)} USDC</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Total Maturity Payout</p>
          <p className="font-mono text-lg">{formatUsdc(payout)} USDC</p>
        </div>
        <div className="flex flex-col items-stretch gap-2 sm:justify-self-end">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/deal/${deal.id}`}>Inspect documents</Link>
          </Button>
          {deal.claimed ? (
            <div className="space-y-1 text-center sm:text-right">
              <Badge variant="success">Settled & Claimed ✓</Badge>
              {claimHash ? (
                <a
                  className="block text-xs text-primary underline-offset-4 hover:underline"
                  href={sepoliaTxUrl(claimHash)}
                  target="_blank"
                  rel="noreferrer"
                >
                  View claim tx
                </a>
              ) : null}
            </div>
          ) : !canClaim ? (
            <Button variant="secondary" disabled>
              In Progress • Est. {deal.durationDays} Days
            </Button>
          ) : !isConnected || !contractsReady ? (
            <Button disabled>Claim Principal + Yield</Button>
          ) : chainId !== arbitrumSepolia.id ? (
            <Button onClick={() => switchChain({ chainId: arbitrumSepolia.id })}>Switch network to claim</Button>
          ) : (
            <Button className="bg-emerald-600 text-white hover:bg-emerald-600/90" disabled={!liveClaim || pending} onClick={claim}>
              {pending ? "Claiming…" : "Claim Principal + Yield"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
