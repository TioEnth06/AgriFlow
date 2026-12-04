"use client";

import { useState } from "react";
import Link from "next/link";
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
import { statusLabel } from "@/lib/deals";
import { formatUsdc, formatYield, payoutFor, txMessage, yieldAmount } from "@/lib/format";

export function Portfolio() {
  const { deals, mode, reason, isLoading, positionsLoading } = useDeals();
  const positions = deals.filter((deal) => deal.userInvestment > 0n);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Portfolio</h1>
        <p className="max-w-2xl text-muted-foreground">
          Active deposits and the fixed yield paid when a buyer settles. Claim is available once a deal is marked settled.
        </p>
      </div>
      <DataNotice reason={reason} />
      {isLoading || (mode === "live" && positionsLoading) ? (
        <p className="text-sm text-muted-foreground">Loading positions…</p>
      ) : positions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">No deposits yet.</p>
          <Button className="mt-4" variant="outline" asChild>
            <Link href="/">Browse pools</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {positions.map((deal) => (
            <PositionCard key={deal.id} deal={deal} live={mode === "live"} />
          ))}
        </div>
      )}
    </div>
  );
}

function PositionCard({ deal, live }: { deal: ReturnType<typeof useDeals>["deals"][number]; live: boolean }) {
  const { isConnected, chainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const yieldDue = yieldAmount(deal.userInvestment, deal.yieldBps);
  const payout = payoutFor(deal.userInvestment, deal.yieldBps);
  const canClaim = deal.status === 4 && !deal.claimed;
  const liveClaim = live && isConnected && chainId === arbitrumSepolia.id && contractsReady && vaultAddress;

  async function claim() {
    if (!vaultAddress || !publicClient) return;
    setPending(true);
    try {
      const hash = await writeContractAsync({
        address: vaultAddress,
        abi: agriTradeVaultAbi,
        functionName: "claim",
        args: [BigInt(deal.id)],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await queryClient.invalidateQueries();
      toast.success("Principal and yield claimed");
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{deal.commodity}</p>
          <CardTitle className="mt-1">
            <Link href={`/deal/${deal.id}`} className="hover:underline">
              {deal.name}
            </Link>
          </CardTitle>
        </div>
        <Badge variant="outline">{statusLabel(deal.status)}</Badge>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <p className="text-xs text-muted-foreground">Principal</p>
          <p className="font-mono text-lg">{formatUsdc(deal.userInvestment)} USDC</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Yield at settlement · {formatYield(deal.yieldBps)}</p>
          <p className="font-mono text-lg">{formatUsdc(yieldDue)} USDC</p>
          <p className="text-xs text-muted-foreground">Payout {formatUsdc(payout)} USDC</p>
        </div>
        <div className="sm:justify-self-end">
          {deal.claimed ? (
            <Button variant="secondary" disabled>
              Claimed
            </Button>
          ) : !canClaim ? (
            <Button variant="outline" disabled>
              Awaiting settlement
            </Button>
          ) : !isConnected || !contractsReady ? (
            <Button disabled title="Connect a wallet on Arbitrum Sepolia to claim">
              Claim funds
            </Button>
          ) : chainId !== arbitrumSepolia.id ? (
            <Button onClick={() => switchChain({ chainId: arbitrumSepolia.id })}>Switch network to claim</Button>
          ) : (
            <Button disabled={!liveClaim || pending} onClick={claim}>
              {pending ? "Claiming…" : "Claim funds"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
