import type { MockReason } from "@/hooks/use-deals";

const copy: Record<Exclude<MockReason, null>, string> = {
  disconnected: "Showing sample pools. Connect a wallet on Arbitrum Sepolia to load live deals.",
  "wrong-network": "Switch to Arbitrum Sepolia to load onchain pools. Sample deals stay on screen until then.",
  unconfigured:
    "Vault address is not set. Deploy AgriTradeVault, then set NEXT_PUBLIC_VAULT_ADDRESS and NEXT_PUBLIC_USDC_ADDRESS.",
};

export function DataNotice({ reason }: { reason: MockReason }) {
  if (!reason) return null;
  return (
    <p className="rounded-md border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">{copy[reason]}</p>
  );
}
