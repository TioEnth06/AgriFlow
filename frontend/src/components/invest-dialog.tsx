"use client";

import { useState } from "react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAccount, usePublicClient, useReadContract, useSwitchChain, useWriteContract } from "wagmi";
import { arbitrumSepolia } from "wagmi/chains";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { agriTradeVaultAbi, mockUsdcAbi } from "@/lib/abi";
import { contractsReady, usdcAddress, vaultAddress } from "@/lib/contracts";
import type { Deal } from "@/lib/deals";
import { formatUsdc, formatYield, parseUsdcInput, payoutFor, txMessage } from "@/lib/format";

export function InvestDialog({
  deal,
  open,
  onOpenChange,
}: {
  deal: Deal;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { address, isConnected, chainId } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { switchChain } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [pending, setPending] = useState<"approve" | "invest" | null>(null);

  const onSepolia = chainId === arbitrumSepolia.id;
  const live = Boolean(isConnected && onSepolia && contractsReady && usdcAddress && vaultAddress && address);
  const parsed = parseUsdcInput(amount);
  const remaining = deal.targetAmount > deal.raisedAmount ? deal.targetAmount - deal.raisedAmount : 0n;

  const { data: balance } = useReadContract({
    address: usdcAddress,
    abi: mockUsdcAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: live },
  });

  const { data: allowance } = useReadContract({
    address: usdcAddress,
    abi: mockUsdcAbi,
    functionName: "allowance",
    args: address && vaultAddress ? [address, vaultAddress] : undefined,
    query: { enabled: live },
  });

  const spendable = typeof balance === "bigint" ? balance : 0n;
  const approved = typeof allowance === "bigint" ? allowance : 0n;
  const needsApproval = parsed !== null && parsed > 0n && approved < parsed;
  const payout = parsed !== null ? payoutFor(parsed, deal.yieldBps) : 0n;

  let blocked: string | null = null;
  if (!isConnected) blocked = "Connect a wallet to invest.";
  else if (!onSepolia) blocked = "Switch to Arbitrum Sepolia to invest.";
  else if (!contractsReady) blocked = "Deploy the vault before investing.";
  else if (deal.status !== 0) blocked = "This pool is no longer accepting deposits.";
  else if (parsed === null || parsed === 0n) blocked = "Enter an amount.";
  else if (parsed > remaining) blocked = `Maximum remaining is ${formatUsdc(remaining)} USDC.`;
  else if (parsed > spendable) blocked = "Not enough Test USDC. Use the faucet first.";

  async function invest() {
    if (!address || !usdcAddress || !vaultAddress || !publicClient || parsed === null || blocked) return;
    try {
      if (approved < parsed) {
        setPending("approve");
        const approveHash = await writeContractAsync({
          address: usdcAddress,
          abi: mockUsdcAbi,
          functionName: "approve",
          args: [vaultAddress, parsed],
        });
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
      }
      setPending("invest");
      const investHash = await writeContractAsync({
        address: vaultAddress,
        abi: agriTradeVaultAbi,
        functionName: "invest",
        args: [BigInt(deal.id), parsed],
      });
      await publicClient.waitForTransactionReceipt({ hash: investHash });
      await queryClient.invalidateQueries();
      toast.success("Investment confirmed");
      setAmount("");
      onOpenChange(false);
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(null);
    }
  }

  const buttonLabel = pending === "approve" ? "Approving USDC…" : pending === "invest" ? "Confirming…" : needsApproval ? "Approve and invest" : "Confirm investment";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invest in {deal.commodity}</DialogTitle>
          <DialogDescription>
            {deal.name}. Fixed return {formatYield(deal.yieldBps)} in {deal.durationDays} days.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`amount-${deal.id}`}>Amount (USDC)</Label>
            <Input
              id={`amount-${deal.id}`}
              inputMode="decimal"
              placeholder="1000.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Remaining capacity {formatUsdc(remaining)} USDC
              {live ? ` · Wallet balance ${formatUsdc(spendable)} USDC` : ""}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-md border border-border bg-muted/40 p-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Principal</dt>
              <dd className="font-mono">{parsed === null ? "—" : `${formatUsdc(parsed)} USDC`}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Payout at settlement</dt>
              <dd className="font-mono">{parsed === null ? "—" : `${formatUsdc(payout)} USDC`}</dd>
            </div>
          </dl>

          {blocked && blocked !== "Enter an amount." && isConnected && onSepolia && contractsReady ? (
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
          ) : (
            <Button className="w-full" disabled={Boolean(blocked) || pending !== null} onClick={invest}>
              {buttonLabel}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
