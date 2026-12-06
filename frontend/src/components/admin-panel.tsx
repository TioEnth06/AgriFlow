"use client";

import { useEffect, useMemo, useState } from "react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAccount, usePublicClient, useReadContract, useWriteContract } from "wagmi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDeals } from "@/hooks/use-deals";
import { agriTradeVaultAbi, mockUsdcAbi } from "@/lib/abi";
import { usdcAddress, vaultAddress } from "@/lib/contracts";
import {
  STATUS_STEPS,
  TRADE_DOMESTIC,
  TRADE_EXPORT,
  statusEnumKey,
  statusLabel,
  type Deal,
} from "@/lib/deals";
import { formatUsdc, parseUsdcInput, payoutFor, sepoliaTxUrl, shortAddress, txMessage, yieldAmount } from "@/lib/format";

const fieldClass = "flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

export function AdminPanel() {
  const { address, isConnected } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { deals, mode, isOwner, owner, isLoading, contractsReady } = useDeals();
  const canWrite = Boolean(isConnected && isOwner && mode === "live" && contractsReady);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Admin Control Panel</h1>
        <p className="max-w-2xl text-muted-foreground">
          Originate PO-backed pools, log physical supply-chain milestones onchain, and execute buyer settlements.
        </p>
      </div>

      {!isConnected ? (
        <Banner
          tone="warn"
          message="Connect the AgriFlow curator wallet to execute state-changing transactions."
          action={
            <Button size="sm" onClick={() => openConnectModal?.()}>
              Connect Wallet
            </Button>
          }
        />
      ) : isLoading && mode === "live" ? (
        <p className="text-sm text-muted-foreground">Checking curator access…</p>
      ) : !canWrite ? (
        <Banner
          tone="warn"
          message={`View-Only Mode: Only the AgriFlow Curator Wallet (${owner ? shortAddress(owner) : "unavailable"}) can execute state-changing transactions.`}
        />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <CreateDeal canWrite={canWrite} />
        <AdvanceMilestone deals={deals} canWrite={canWrite} />
        <SettleDeal deals={deals} canWrite={canWrite} />
      </div>
    </div>
  );
}

function Banner({
  tone,
  message,
  action,
}: {
  tone: "warn";
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={
        tone === "warn"
          ? "flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-950 dark:text-amber-100"
          : "rounded-lg border px-4 py-3 text-sm"
      }
    >
      <p>{message}</p>
      {action}
    </div>
  );
}

function CreateDeal({ canWrite }: { canWrite: boolean }) {
  const [name, setName] = useState("Cocoa Beans Processing — Batch #03");
  const [commodity, setCommodity] = useState("Fermented Cocoa Beans");
  const [target, setTarget] = useState("100000");
  const [yieldPct, setYieldPct] = useState("2.5");
  const [duration, setDuration] = useState("14");
  const [tradeType, setTradeType] = useState(String(TRADE_EXPORT));
  const [docHash, setDocHash] = useState("");
  const [pending, setPending] = useState(false);
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canWrite || !vaultAddress || !publicClient) return;
    const targetAmount = parseUsdcInput(target);
    const bps = Math.round(Number(yieldPct) * 100);
    const days = Number(duration);
    if (!name.trim() || !commodity.trim() || targetAmount === null || targetAmount === 0n) {
      toast.error("Enter a name, commodity, and target amount.");
      return;
    }
    if (!Number.isFinite(bps) || bps < 1 || bps > 1000) {
      toast.error("Yield must be between 0.01% and 10%.");
      return;
    }
    if (!Number.isInteger(days) || days < 7 || days > 21) {
      toast.error("Duration must be 7 to 21 days.");
      return;
    }

    setPending(true);
    try {
      const hash = await writeContractAsync({
        address: vaultAddress,
        abi: agriTradeVaultAbi,
        functionName: "createDeal",
        args: [name.trim(), commodity.trim(), Number(tradeType), targetAmount, BigInt(bps), BigInt(days), docHash.trim()],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await queryClient.invalidateQueries();
      toast.success("Trade pool launched", {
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
      <CardHeader>
        <CardTitle>Create New Trade Pool</CardTitle>
        <CardDescription>Launch a PO-backed pool in the Funding status.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={submit}>
          <Field label="Deal Title" htmlFor="deal-name">
            <Input id="deal-name" value={name} onChange={(event) => setName(event.target.value)} disabled={!canWrite} />
          </Field>
          <Field label="Commodity" htmlFor="deal-commodity">
            <Input
              id="deal-commodity"
              value={commodity}
              onChange={(event) => setCommodity(event.target.value)}
              disabled={!canWrite}
            />
          </Field>
          <Field label="Trade Type" htmlFor="deal-trade-type">
            <select
              id="deal-trade-type"
              className={fieldClass}
              value={tradeType}
              onChange={(event) => setTradeType(event.target.value)}
              disabled={!canWrite}
            >
              <option value={TRADE_DOMESTIC}>Domestic Factory Offtake (GRN/BAST)</option>
              <option value={TRADE_EXPORT}>International Export (FOB/BL)</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target Amount (USDC)" htmlFor="deal-target">
              <Input id="deal-target" inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} disabled={!canWrite} />
            </Field>
            <Field label="Fixed Yield (%)" htmlFor="deal-yield">
              <Input id="deal-yield" inputMode="decimal" value={yieldPct} onChange={(event) => setYieldPct(event.target.value)} disabled={!canWrite} />
            </Field>
          </div>
          <Field label="Cycle Duration (Days)" htmlFor="deal-duration">
            <select
              id="deal-duration"
              className={fieldClass}
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              disabled={!canWrite}
            >
              {Array.from({ length: 15 }, (_, index) => index + 7).map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Offtake document hash (optional)" htmlFor="deal-hash">
            <Input id="deal-hash" value={docHash} onChange={(event) => setDocHash(event.target.value)} disabled={!canWrite} placeholder="ipfs://…" />
          </Field>
          <Button type="submit" disabled={!canWrite || pending}>
            {pending ? "Launching…" : "Launch Trade Pool"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function AdvanceMilestone({ deals, canWrite }: { deals: Deal[]; canWrite: boolean }) {
  const movable = deals.filter((deal) => deal.status < 3);
  const [dealId, setDealId] = useState(movable[0] ? String(movable[0].id) : "");
  const [docHash, setDocHash] = useState("");
  const [pending, setPending] = useState(false);
  const selected = movable.find((deal) => String(deal.id) === dealId) ?? movable[0];
  const nextStatus = selected ? selected.status + 1 : 1;
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (selected && String(selected.id) !== dealId) setDealId(String(selected.id));
  }, [selected, dealId]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canWrite || !selected || !vaultAddress || !publicClient) return;
    setPending(true);
    try {
      const hash = await writeContractAsync({
        address: vaultAddress,
        abi: agriTradeVaultAbi,
        functionName: "advanceMilestone",
        args: [BigInt(selected.id), nextStatus, docHash.trim()],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await queryClient.invalidateQueries();
      toast.success(`Moved to ${statusEnumKey(nextStatus)}`, {
        action: { label: "View tx", onClick: () => window.open(sepoliaTxUrl(hash), "_blank") },
      });
      setDocHash("");
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Update Supply Chain Milestone</CardTitle>
        <CardDescription>Advance exactly one milestone. Settlement is a separate action.</CardDescription>
      </CardHeader>
      <CardContent>
        {movable.length === 0 ? (
          <p className="text-sm text-muted-foreground">No deals can move forward. POD-verified deals are ready to settle.</p>
        ) : (
          <form className="space-y-3" onSubmit={submit}>
            <Field label="Select Active Deal" htmlFor="advance-deal">
              <select
                id="advance-deal"
                className={fieldClass}
                value={selected ? String(selected.id) : ""}
                onChange={(event) => setDealId(event.target.value)}
                disabled={!canWrite}
              >
                {movable.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    #{deal.id} · {deal.name} · {statusEnumKey(deal.status)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Next Milestone Status" htmlFor="advance-status">
              <select id="advance-status" className={fieldClass} value={nextStatus} disabled>
                {STATUS_STEPS.filter((step) => step.id > 0 && step.id < 4).map((step) => (
                  <option key={step.id} value={step.id}>
                    {step.enumKey}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-xs text-muted-foreground">{statusLabel(nextStatus)}</p>
            <Field label="Document Verification Hash / Reference" htmlFor="advance-hash">
              <Input
                id="advance-hash"
                placeholder="GRN-2026-104 | Weighbridge Verified"
                value={docHash}
                onChange={(event) => setDocHash(event.target.value)}
                disabled={!canWrite}
              />
            </Field>
            <Button type="submit" disabled={!canWrite || pending || !selected}>
              {pending ? "Updating…" : "Update Milestone Onchain"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function SettleDeal({ deals, canWrite }: { deals: Deal[]; canWrite: boolean }) {
  const ready = useMemo(() => deals.filter((deal) => deal.status === 3 && deal.raisedAmount > 0n), [deals]);
  const [dealId, setDealId] = useState(ready[0] ? String(ready[0].id) : "");
  const [pending, setPending] = useState<"mint" | "approve" | "settle" | null>(null);
  const selected = ready.find((deal) => String(deal.id) === dealId) ?? ready[0];
  const principal = selected?.raisedAmount ?? 0n;
  const yieldDue = selected ? yieldAmount(selected.raisedAmount, selected.yieldBps) : 0n;
  const payout = selected ? payoutFor(selected.raisedAmount, selected.yieldBps) : 0n;
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();

  const { data: balance, refetch: refetchBalance } = useReadContract({
    address: usdcAddress,
    abi: mockUsdcAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address && usdcAddress && selected) },
  });
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: usdcAddress,
    abi: mockUsdcAbi,
    functionName: "allowance",
    args: address && vaultAddress ? [address, vaultAddress] : undefined,
    query: { enabled: Boolean(address && usdcAddress && vaultAddress && selected) },
  });

  const spendable = typeof balance === "bigint" ? balance : 0n;
  const approved = typeof allowance === "bigint" ? allowance : 0n;
  const needsApproval = payout > 0n && approved < payout;

  useEffect(() => {
    if (selected && String(selected.id) !== dealId) setDealId(String(selected.id));
  }, [selected, dealId]);

  async function mint() {
    if (!canWrite || !address || !usdcAddress || !publicClient || payout === 0n) return;
    setPending("mint");
    try {
      const hash = await writeContractAsync({
        address: usdcAddress,
        abi: mockUsdcAbi,
        functionName: "mint",
        args: [address, payout],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await refetchBalance();
      await queryClient.invalidateQueries();
      toast.success("Settlement USDC minted", {
        action: { label: "View tx", onClick: () => window.open(sepoliaTxUrl(hash), "_blank") },
      });
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(null);
    }
  }

  async function approve() {
    if (!canWrite || !usdcAddress || !vaultAddress || !publicClient || payout === 0n) return;
    setPending("approve");
    try {
      const hash = await writeContractAsync({
        address: usdcAddress,
        abi: mockUsdcAbi,
        functionName: "approve",
        args: [vaultAddress, payout],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await refetchAllowance();
      toast.success("Repayment USDC approved", {
        action: { label: "View tx", onClick: () => window.open(sepoliaTxUrl(hash), "_blank") },
      });
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(null);
    }
  }

  async function settle() {
    if (!canWrite || !selected || !vaultAddress || !publicClient) return;
    setPending("settle");
    try {
      const hash = await writeContractAsync({
        address: vaultAddress,
        abi: agriTradeVaultAbi,
        functionName: "settleDeal",
        args: [BigInt(selected.id)],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await queryClient.invalidateQueries();
      toast.success("Settlement deposited — claims unlocked", {
        action: { label: "View tx", onClick: () => window.open(sepoliaTxUrl(hash), "_blank") },
      });
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(null);
    }
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Buyer Settlement & Yield Distribution</CardTitle>
        <CardDescription>Deposit principal plus fixed yield so investors can claim from Portfolio.</CardDescription>
      </CardHeader>
      <CardContent>
        {ready.length === 0 ? (
          <p className="text-sm text-muted-foreground">No POD-verified deals are waiting for buyer funds.</p>
        ) : (
          <div className="space-y-4">
            <Field label="Select Deal to Settle" htmlFor="settle-deal">
              <select
                id="settle-deal"
                className={fieldClass}
                value={selected ? String(selected.id) : ""}
                onChange={(event) => setDealId(event.target.value)}
                disabled={!canWrite}
              >
                {ready.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    #{deal.id} · {deal.name}
                  </option>
                ))}
              </select>
            </Field>

            <dl className="grid gap-2 rounded-md border border-border bg-muted/40 p-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-muted-foreground">Raised Principal</dt>
                <dd className="font-mono text-base font-medium">${formatUsdc(principal)} USDC</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Required Yield Payout</dt>
                <dd className="font-mono text-base font-medium">${formatUsdc(yieldDue)} USDC</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Total Repayment Required</dt>
                <dd className="font-mono text-base font-medium">${formatUsdc(payout)} USDC</dd>
              </div>
            </dl>

            <p className="text-sm text-muted-foreground">
              Operator balance <span className="font-mono text-foreground">{formatUsdc(spendable)} USDC</span>
              {" · "}
              Allowance <span className="font-mono text-foreground">{formatUsdc(approved)} USDC</span>
            </p>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={!canWrite || pending !== null || spendable >= payout} onClick={mint}>
                {pending === "mint" ? "Minting…" : "Mint settlement USDC"}
              </Button>
              {needsApproval ? (
                <Button type="button" disabled={!canWrite || pending !== null || spendable < payout} onClick={approve}>
                  {pending === "approve" ? "Approving…" : "Approve Repayment USDC"}
                </Button>
              ) : (
                <Button type="button" disabled={!canWrite || pending !== null || spendable < payout || payout === 0n} onClick={settle}>
                  {pending === "settle" ? "Settling…" : "Deposit Settlement & Unlock Claims"}
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
