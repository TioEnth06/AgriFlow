import { isAddress, zeroAddress } from "viem";
import { deployed } from "@/lib/deployed";

function pickAddress(envValue: string | undefined, fallback: string): `0x${string}` | undefined {
  const candidate = (envValue && envValue.length > 0 ? envValue : fallback) as `0x${string}`;
  if (!isAddress(candidate) || candidate.toLowerCase() === zeroAddress) return undefined;
  return candidate;
}

export const usdcAddress = pickAddress(process.env.NEXT_PUBLIC_USDC_ADDRESS, deployed.usdc);
export const vaultAddress = pickAddress(process.env.NEXT_PUBLIC_VAULT_ADDRESS, deployed.vault);
export const contractsReady = Boolean(usdcAddress && vaultAddress);

export const FAUCET_AMOUNT = 10_000n * 1_000_000n;
