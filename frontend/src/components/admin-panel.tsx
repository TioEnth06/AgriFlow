"use client";

import { useMemo, useState } from "react";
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
import { STATUS_STEPS, TRADE_DOMESTIC, TRADE_EXPORT, statusLabel } from "@/lib/deals";
import { formatUsdc, parseUsdcInput, payoutFor, txMessage } from "@/lib/format";

const fieldClass = "flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

export function AdminPanel() {
  const { address } = useAccount();
  const { deals, mode, isOwner, owner, isLoading, contractsReady } = useDeals();

  if (!address || mode !== "live" || !contractsReady) {
    return (
      <Locked
        title="Connect the operator wallet"
        body="Deal creation, milestone updates, and settlement are limited to the vault owner on Arbitrum Sepolia."
      />
    );
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Checking operator access…</p>;

  if (!isOwner) {
    return (
      <Locked
        title="Connect the operator wallet"
        body={
          owner
            ? `This panel is restricted to ${owner}. The connected wallet is ${address}.`
            : "The vault owner could not be read. Confirm the contract address and network."
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Operator</h1>
        <p className="max-w-2xl text-muted-foreground">
          Open a trade pool, record physical milestones, and deposit buyer principal plus yield to settle.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <CreateDeal />
        <AdvanceMilestone deals={deals} />
        <SettleDeal deals={deals} />
      </div>
    </div>
  );
}

function Locked({ title, body }: { title: string; body: string }) {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Operator</h1>
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{body}</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

function CreateDeal() {
  const [name, setName] = useState("Batch #01: Robusta Coffee Export");
  const [commodity, setCommodity] = useState("Robusta Coffee");
  const [target, setTarget] = useState("100000");
  const [yieldPct, setYieldPct] = useState("2.5");
  const [duration, setDuration] = useState("14");
  const [tradeType, setTradeType] = useState(String(TRADE_EXPORT));
  const [docHash, setDocHash] = useState("ipfs://QmAgriFlowOfftake");
  const [pending, setPending] = useState(false);
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!vaultAddress || !publicClient) return;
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
      toast.success("Trade pool created");
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create deal</CardTitle>
        <CardDescription>Opens a pool in the funding status.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={submit}>
          <Field label="Name" htmlFor="deal-name">
            <Input id="deal-name" value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Commodity" htmlFor="deal-commodity">
            <Input id="deal-commodity" value={commodity} onChange={(event) => setCommodity(event.target.value)} />
          </Field>
          <Field label="Trade type" htmlFor="deal-trade-type">
            <select
              id="deal-trade-type"
              className={fieldClass}
              value={tradeType}
              onChange={(event) => setTradeType(event.target.value)}
            >
              <option value={TRADE_DOMESTIC}>Domestic - GRN/BAST</option>
              <option value={TRADE_EXPORT}>Export - FOB/BL</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target (USDC)" htmlFor="deal-target">
              <Input id="deal-target" inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} />
            </Field>
            <Field label="Fixed yield (%)" htmlFor="deal-yield">
              <Input id="deal-yield" inputMode="decimal" value={yieldPct} onChange={(event) => setYieldPct(event.target.value)} />
            </Field>
          </div>
          <Field label="Duration (days)" htmlFor="deal-duration">
            <select id="deal-duration" className={fieldClass} value={duration} onChange={(event) => setDuration(event.target.value)}>
              {Array.from({ length: 15 }, (_, index) => index + 7).map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Offtake document hash" htmlFor="deal-hash">
            <Input id="deal-hash" value={docHash} onChange={(event) => setDocHash(event.target.value)} />
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create pool"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function AdvanceMilestone({ deals }: { deals: ReturnType<typeof useDeals>["deals"] }) {
  const movable = deals.filter((deal) => deal.status < 3);
  const [dealId, setDealId] = useState(movable[0] ? String(movable[0].id) : "");
  const [docHash, setDocHash] = useState("");
  const [pending, setPending] = useState(false);
  const selected = movable.find((deal) => String(deal.id) === dealId) ?? movable[0];
  const nextStatus = selected ? selected.status + 1 : 1;
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || !vaultAddress || !publicClient) return;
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
      toast.success(`Moved to ${statusLabel(nextStatus)}`);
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
        <CardTitle>Advance milestone</CardTitle>
        <CardDescription>One step at a time. Settlement is a separate action.</CardDescription>
      </CardHeader>
      <CardContent>
        {movable.length === 0 ? (
          <p className="text-sm text-muted-foreground">No deals can move forward. Shipped deals are ready to settle.</p>
        ) : (
          <form className="space-y-3" onSubmit={submit}>
            <Field label="Deal" htmlFor="advance-deal">
              <select
                id="advance-deal"
                className={fieldClass}
                value={selected ? String(selected.id) : ""}
                onChange={(event) => setDealId(event.target.value)}
              >
                {movable.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    {deal.id} · {deal.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Next status" htmlFor="advance-status">
              <select id="advance-status" className={fieldClass} value={nextStatus} disabled>
                {STATUS_STEPS.filter((step) => step.id > 0 && step.id < 4).map((step) => (
                  <option key={step.id} value={step.id}>
                    {step.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={selected?.tradeType === TRADE_DOMESTIC ? "GRN / BAST hash" : "Bill of lading hash"}
              htmlFor="advance-hash"
            >
              <Input
                id="advance-hash"
                placeholder="ipfs://… (optional)"
                value={docHash}
                onChange={(event) => setDocHash(event.target.value)}
              />
            </Field>
            <Button type="submit" disabled={pending || !selected}>
              {pending ? "Updating…" : "Update milestone"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function SettleDeal({ deals }: { deals: ReturnType<typeof useDeals>["deals"] }) {
  const ready = useMemo(() => deals.filter((deal) => deal.status === 3 && deal.raisedAmount > 0n), [deals]);
  const [dealId, setDealId] = useState(ready[0] ? String(ready[0].id) : "");
  const [pending, setPending] = useState<"mint" | "settle" | null>(null);
  const selected = ready.find((deal) => String(deal.id) === dealId) ?? ready[0];
  const payout = selected ? payoutFor(selected.raisedAmount, selected.yieldBps) : 0n;
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();

  const { data: balance } = useReadContract({
    address: usdcAddress,
    abi: mockUsdcAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address && usdcAddress && selected) },
  });
  const spendable = typeof balance === "bigint" ? balance : 0n;

  async function mint() {
    if (!address || !usdcAddress || !publicClient || payout === 0n) return;
    setPending("mint");
    try {
      const hash = await writeContractAsync({
        address: usdcAddress,
        abi: mockUsdcAbi,
        functionName: "mint",
        args: [address, payout],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await queryClient.invalidateQueries();
      toast.success("Settlement USDC minted");
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(null);
    }
  }

  async function settle() {
    if (!selected || !vaultAddress || !usdcAddress || !publicClient) return;
    setPending("settle");
    try {
      const approveHash = await writeContractAsync({
        address: usdcAddress,
        abi: mockUsdcAbi,
        functionName: "approve",
        args: [vaultAddress, payout],
      });
      await publicClient.waitForTransactionReceipt({ hash: approveHash });
      const settleHash = await writeContractAsync({
        address: vaultAddress,
        abi: agriTradeVaultAbi,
        functionName: "settleDeal",
        args: [BigInt(selected.id)],
      });
      await publicClient.waitForTransactionReceipt({ hash: settleHash });
      await queryClient.invalidateQueries();
      toast.success("Deal settled");
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setPending(null);
    }
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Settle deal</CardTitle>
        <CardDescription>Deposits raised principal plus the fixed yield, then marks the pool settled.</CardDescription>
      </CardHeader>
      <CardContent>
        {ready.length === 0 ? (
          <p className="text-sm text-muted-foreground">No shipped deals are waiting for buyer funds.</p>
        ) : (
          <div className="space-y-3">
            <Field label="Deal" htmlFor="settle-deal">
              <select id="settle-deal" className={fieldClass} value={selected ? String(selected.id) : ""} onChange={(event) => setDealId(event.target.value)}>
                {ready.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    {deal.id} · {deal.name}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-sm text-muted-foreground">
              Buyer payment due: <span className="font-mono text-foreground">{formatUsdc(payout)} USDC</span>
              {" · "}
              Operator balance <span className="font-mono text-foreground">{formatUsdc(spendable)} USDC</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={pending !== null || spendable >= payout} onClick={mint}>
                {pending === "mint" ? "Minting…" : "Mint settlement USDC"}
              </Button>
              <Button type="button" disabled={pending !== null || spendable < payout} onClick={settle}>
                {pending === "settle" ? "Settling…" : "Approve and settle"}
              </Button>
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
