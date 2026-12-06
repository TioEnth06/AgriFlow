"use client";

import { useState } from "react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAccount, usePublicClient, useReadContract, useSwitchChain, useWriteContract } from "wagmi";
import { arbitrumSepolia } from "wagmi/chains";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { agriTradeVaultAbi, mockUsdcAbi } from "@/lib/abi";
import { FAUCET_AMOUNT, contractsReady, usdcAddress, vaultAddress } from "@/lib/contracts";
import type { Deal } from "@/lib/deals";
import {
  formatUsdc,
  formatYield,
  parseUsdcInput,
  payoutFor,
  sepoliaTxUrl,
  txMessage,
  yieldAmount,
} from "@/lib/format";

const PRESETS = [
  { label: "$1,000", value: "1000" },
  { label: "$5,000", value: "5000" },
  { label: "$10,000", value: "10000" },
] as const;

export function InvestWidget({ deal }: { deal: Deal }) {
  const { address, isConnected, chainId } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { switchChain } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [pending, setPending] = useState<"approve" | "invest" | "mint" | null>(null);

  const onSepolia = chainId === arbitrumSepolia.id;
  const live = Boolean(isConnected && onSepolia && contractsReady && usdcAddress && vaultAddress && address);
  const parsed = parseUsdcInput(amount);
  const remaining = deal.targetAmount > deal.raisedAmount ? deal.targetAmount - deal.raisedAmount : 0n;
  const fundingOpen = deal.status === 0;

  const { data: balance, refetch: refetchBalance } = useReadContract({
    address: usdcAddress,
    abi: mockUsdcAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: live },
  });

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: usdcAddress,
    abi: mockUsdcAbi,
    functionName: "allowance",
    args: address && vaultAddress ? [address, vaultAddress] : undefined,
    query: { enabled: live },
  });

  const spendable = typeof balance === "bigint" ? balance : 0n;
  const approved = typeof allowance === "bigint" ? allowance : 0n;
  const needsApproval = parsed !== null && parsed > 0n && approved < parsed;
  const yieldDue = parsed !== null ? yieldAmount(parsed, deal.yieldBps) : 0n;
  const payout = parsed !== null ? payoutFor(parsed, deal.yieldBps) : 0n;

  let blocked: string | null = null;
  if (!fundingOpen) blocked = "This pool is no longer accepting deposits.";
  else if (!isConnected) blocked = "Connect a wallet to invest.";
  else if (!onSepolia) blocked = "Switch to Arbitrum Sepolia to invest.";
  else if (!contractsReady) blocked = "Deploy the vault before investing.";
  else if (parsed === null || parsed === 0n) blocked = "Enter an amount.";
  else if (parsed > remaining) blocked = `Maximum remaining is ${formatUsdc(remaining)} USDC.`;
  else if (parsed > spendable) blocked = "Not enough Test USDC. Mint test funds first.";

  async function mintFaucet() {
    if (!address || !usdcAddress || !publicClient) return;
    setPending("mint");
    try {
      const hash = await writeContractAsync({
        address: usdcAddress,
        abi: mockUsdcAbi,
        functionName: "mint",
        args: [address, FAUCET_AMOUNT],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await refetchBalance();
      await queryClient.invalidateQueries();
      toast.success("Minted 10,000 Test USDC", {
        action: { label: "View tx", onClick: () => window.open(sepoliaTxUrl(hash), "_blank") },
      });
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(null);
    }
  }

  async function approve() {
    if (!usdcAddress || !vaultAddress || !publicClient || parsed === null) return;
    setPending("approve");
    try {
      const hash = await writeContractAsync({
        address: usdcAddress,
        abi: mockUsdcAbi,
        functionName: "approve",
        args: [vaultAddress, parsed],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await refetchAllowance();
      toast.success("USDC approved", {
        action: { label: "View tx", onClick: () => window.open(sepoliaTxUrl(hash), "_blank") },
      });
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(null);
    }
  }

  async function fund() {
    if (!vaultAddress || !publicClient || parsed === null || blocked) return;
    setPending("invest");
    try {
      const hash = await writeContractAsync({
        address: vaultAddress,
        abi: agriTradeVaultAbi,
        functionName: "invest",
        args: [BigInt(deal.id), parsed],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await queryClient.invalidateQueries();
      toast.success("Pool funded", {
        description: "Principal locked in the vault.",
        action: { label: "View tx", onClick: () => window.open(sepoliaTxUrl(hash), "_blank") },
      });
      setAmount("");
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(null);
    }
  }

  function setMaxRemaining() {
    const max = remaining < spendable ? remaining : spendable;
    const whole = max / 1_000_000n;
    const frac = (max % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
    setAmount(frac ? `${whole}.${frac}` : `${whole}`);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fund this pool</CardTitle>
        <CardDescription>
          Fixed return {formatYield(deal.yieldBps)} over {deal.durationDays} days. Approve Mock USDC, then fund.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Wallet MockUSDC</p>
            <p className="font-mono font-medium">{live ? `${formatUsdc(spendable)} USDC` : "—"}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-auto px-2 py-1 text-primary"
            disabled={!live || pending !== null}
            onClick={mintFaucet}
          >
            {pending === "mint" ? "Minting…" : "Mint 10k Test USDC"}
          </Button>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`fund-amount-${deal.id}`}>Amount (USDC)</Label>
          <Input
            id={`fund-amount-${deal.id}`}
            inputMode="decimal"
            placeholder="1000.00"
            value={amount}
            disabled={!fundingOpen}
            onChange={(event) => setAmount(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <Button
                key={preset.value}
                type="button"
                size="sm"
                variant="outline"
                disabled={!fundingOpen}
                onClick={() => setAmount(preset.value)}
              >
                {preset.label}
              </Button>
            ))}
            <Button type="button" size="sm" variant="outline" disabled={!fundingOpen || !live} onClick={setMaxRemaining}>
              Max Remaining
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Remaining capacity {formatUsdc(remaining)} USDC</p>
        </div>

        <dl className="space-y-2 rounded-md border border-border bg-muted/40 p-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Principal</dt>
            <dd className="font-mono">{parsed === null ? "—" : `${formatUsdc(parsed)} USDC`}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Fixed Yield (+{formatYield(deal.yieldBps)})</dt>
            <dd className="font-mono">{parsed === null ? "—" : `${formatUsdc(yieldDue)} USDC`}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-border pt-2 font-medium">
            <dt>Total Payout at Maturity</dt>
            <dd className="font-mono">{parsed === null ? "—" : `${formatUsdc(payout)} USDC`}</dd>
          </div>
        </dl>

        {blocked && blocked !== "Enter an amount." && blocked !== "Connect a wallet to invest." ? (
          <p className="text-sm text-muted-foreground">{blocked}</p>
        ) : null}

        {!isConnected ? (
          <Button className="w-full" onClick={() => openConnectModal?.()}>
            Connect wallet
          </Button>
        ) : !onSepolia ? (
          <Button className="w-full" onClick={() => switchChain({ chainId: arbitrumSepolia.id })}>
            Switch to Arbitrum Sepolia
          </Button>
        ) : !fundingOpen ? (
          <Button className="w-full" disabled>
            Funding closed
          </Button>
        ) : needsApproval ? (
          <Button className="w-full" disabled={Boolean(blocked) || pending !== null} onClick={approve}>
            {pending === "approve" ? "Approving…" : "Step 1: Approve USDC"}
          </Button>
        ) : (
          <Button className="w-full" disabled={Boolean(blocked) || pending !== null} onClick={fund}>
            {pending === "invest" ? "Confirming…" : "Step 2: Fund Pool"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
