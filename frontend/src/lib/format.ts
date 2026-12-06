export const USDC_DECIMALS = 6;
const USDC_BASE = 1_000_000n;

export function formatUsdc(amount: bigint, digits = 2): string {
  const negative = amount < 0n;
  const value = negative ? -amount : amount;
  const whole = value / USDC_BASE;
  const fraction = value % USDC_BASE;
  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (digits <= 0) return `${negative ? "-" : ""}${wholeStr}`;
  const frac = fraction.toString().padStart(USDC_DECIMALS, "0").slice(0, digits);
  return `${negative ? "-" : ""}${wholeStr}.${frac}`;
}

export function formatUsd(amount: bigint): string {
  return `$${formatUsdc(amount, 0)}`;
}

export function formatYield(yieldBps: number): string {
  const percent = yieldBps / 100;
  const text = Number(percent.toFixed(2)).toString();
  return `${text}%`;
}

export function payoutFor(principal: bigint, yieldBps: number): bigint {
  return (principal * BigInt(10_000 + yieldBps)) / 10_000n;
}

export function yieldAmount(principal: bigint, yieldBps: number): bigint {
  return payoutFor(principal, yieldBps) - principal;
}

export function parseUsdcInput(value: string): bigint | null {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{0,6})?$/.test(trimmed)) return null;
  const [whole, frac = ""] = trimmed.split(".");
  const padded = `${frac}000000`.slice(0, USDC_DECIMALS);
  return BigInt(whole) * USDC_BASE + BigInt(padded);
}

export function formatDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function ipfsUrl(hash: string): string | null {
  const trimmed = hash.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  const cid = trimmed.replace(/^ipfs:\/\//, "");
  if (!cid) return null;
  return `https://ipfs.io/ipfs/${cid}`;
}

export function progressPercent(raised: bigint, target: bigint): number {
  if (target <= 0n) return 0;
  const bps = Number((raised * 10_000n) / target);
  return Math.min(100, bps / 100);
}

export function txMessage(error: unknown): string {
  if (typeof error === "object" && error && "shortMessage" in error) {
    const shortMessage = (error as { shortMessage?: unknown }).shortMessage;
    if (typeof shortMessage === "string" && shortMessage.length > 0) return shortMessage;
  }
  if (error instanceof Error && error.message) return error.message;
  return "Transaction failed";
}

export function sepoliaTxUrl(hash: string): string {
  return `https://sepolia.arbiscan.io/tx/${hash}`;
}

export function shortAddress(address: string): string {
  if (address.length < 10) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
