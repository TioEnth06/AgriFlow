export const TRADE_DOMESTIC = 0;
export const TRADE_EXPORT = 1;

export type Deal = {
  id: number;
  name: string;
  commodity: string;
  tradeType: number;
  targetAmount: bigint;
  raisedAmount: bigint;
  yieldBps: number;
  durationDays: number;
  status: number;
  ipfsDocHash: string;
  createdAt: number;
  userInvestment: bigint;
  claimed: boolean;
};

export const STATUS_STEPS = [
  {
    id: 0,
    enumKey: "FUNDING",
    label: "Pool Open & USDC Escrowed on Arbitrum",
    detail: "Liquidity providers lock Mock USDC into the pool on Arbitrum Sepolia.",
  },
  {
    id: 1,
    enumKey: "CASH_DISBURSED",
    label: "100% Cash Disbursed to Farmers (Compliant Local Off-Ramp)",
    detail: "Raise is paid to suppliers for the raw commodity via a compliant local off-ramp.",
  },
  {
    id: 2,
    enumKey: "PROCESSING",
    label: "Sorting, Drying & Quality Control (QC)",
    detail: "The lot is processed and checked against the domestic or export purchase order.",
  },
  {
    id: 3,
    enumKey: "DELIVERED_POD_VERIFIED",
    label: "Proof of Delivery Verified (Factory GRN/BAST or Export BL)",
    detail: "Proof of delivery is on file: a goods receipt for a domestic factory, or a bill of lading for export.",
  },
  {
    id: 4,
    enumKey: "SETTLED",
    label: "Buyer Payment Settled & Yield Claimable",
    detail: "Buyer funds are in the vault. Lenders can claim principal and yield.",
  },
] as const;

export function statusLabel(status: number): string {
  return STATUS_STEPS[status]?.label ?? "Unknown";
}

export function statusEnumKey(status: number): string {
  return STATUS_STEPS[status]?.enumKey ?? "UNKNOWN";
}

export function cardStatusPill(status: number): string {
  if (status === 0) return "Funding Open";
  if (status === 4) return "Settled";
  return "In Processing";
}

export function tradeTypeLabel(tradeType: number): string {
  return tradeType === TRADE_DOMESTIC ? "Domestic Offtake (GRN)" : "Export Trade (FOB/BL)";
}

export function tradeTypeBadgeLabel(tradeType: number): string {
  return tradeType === TRADE_DOMESTIC ? "Domestic • GRN/BAST" : "Export • FOB/BL";
}

export function tradeTypeShortLabel(tradeType: number): string {
  return tradeType === TRADE_DOMESTIC ? "Domestic GRN" : "Export BL";
}

export function offtakeTypeLabel(tradeType: number): string {
  return tradeType === TRADE_DOMESTIC ? "Verified Factory PO" : "Export LC/FOB";
}

export function farmCashNote(status: number): { label: string; detail: string } {
  if (status >= 1) {
    return {
      label: "Farm cash recorded",
      detail: "Farm cash is recorded. The pool has left funding.",
    };
  }
  return {
    label: "Awaiting farm payment",
    detail: "Farm cash is recorded when the operator closes funding and pays suppliers.",
  };
}

export function normalizeDeal(raw: unknown): Omit<Deal, "userInvestment" | "claimed"> | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.name !== "string" || typeof row.commodity !== "string") return null;

  return {
    id: readNumber(row.id),
    name: row.name,
    commodity: row.commodity,
    tradeType: readNumber(row.tradeType),
    targetAmount: readBigint(row.targetAmount),
    raisedAmount: readBigint(row.raisedAmount),
    yieldBps: readNumber(row.yieldBps),
    durationDays: readNumber(row.durationDays),
    status: readNumber(row.status),
    ipfsDocHash: typeof row.ipfsDocHash === "string" ? row.ipfsDocHash : "",
    createdAt: readNumber(row.createdAt),
  };
}

function readBigint(value: unknown): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" && Number.isFinite(value)) return BigInt(Math.trunc(value));
  return 0n;
}

function readNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "bigint") return Number(value);
  return 0;
}
