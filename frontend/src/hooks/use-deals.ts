"use client";

import { useMemo } from "react";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { arbitrumSepolia } from "wagmi/chains";
import { agriTradeVaultAbi } from "@/lib/abi";
import { contractsReady, vaultAddress } from "@/lib/contracts";
import { normalizeDeal, type Deal } from "@/lib/deals";
import { MOCK_DEALS, MOCK_VOLUME } from "@/lib/mock-deals";

export type DataMode = "live" | "mock";
export type MockReason = "disconnected" | "wrong-network" | "unconfigured" | null;

export function useDeals() {
  const { address, isConnected, chainId } = useAccount();
  const onSepolia = chainId === arbitrumSepolia.id;

  let reason: MockReason = null;
  if (!contractsReady) reason = "unconfigured";
  else if (!isConnected) reason = "disconnected";
  else if (!onSepolia) reason = "wrong-network";

  const live = reason === null && Boolean(vaultAddress);

  const { data: count, isLoading: countLoading, isError } = useReadContract({
    address: vaultAddress,
    abi: agriTradeVaultAbi,
    functionName: "dealCount",
    query: { enabled: live, refetchInterval: 12_000 },
  });

  const total = Number(count ?? 0n);

  const { data: dealResults, isLoading: dealsLoading } = useReadContracts({
    contracts: Array.from({ length: total }, (_, id) => ({
      address: vaultAddress!,
      abi: agriTradeVaultAbi,
      functionName: "getDeal" as const,
      args: [BigInt(id)] as const,
    })),
    query: { enabled: live && total > 0, refetchInterval: 12_000 },
  });

  const chainDeals = useMemo(() => {
    if (!dealResults) return [];
    return dealResults.flatMap((item) => {
      if (item.status !== "success") return [];
      const deal = normalizeDeal(item.result);
      return deal ? [deal] : [];
    });
  }, [dealResults]);

  const { data: positionResults, isLoading: positionsLoading } = useReadContracts({
    contracts: chainDeals.flatMap((deal) => [
      {
        address: vaultAddress!,
        abi: agriTradeVaultAbi,
        functionName: "investments" as const,
        args: [BigInt(deal.id), address!] as const,
      },
      {
        address: vaultAddress!,
        abi: agriTradeVaultAbi,
        functionName: "claimed" as const,
        args: [BigInt(deal.id), address!] as const,
      },
    ]),
    query: { enabled: live && Boolean(address) && chainDeals.length > 0, refetchInterval: 12_000 },
  });

  const { data: volume } = useReadContract({
    address: vaultAddress,
    abi: agriTradeVaultAbi,
    functionName: "totalVolume",
    query: { enabled: live, refetchInterval: 12_000 },
  });

  const { data: owner } = useReadContract({
    address: vaultAddress,
    abi: agriTradeVaultAbi,
    functionName: "owner",
    query: { enabled: live },
  });

  const deals = useMemo<Deal[]>(() => {
    if (!live) return MOCK_DEALS;
    return chainDeals.map((deal, index) => {
      const investment = positionResults?.[index * 2];
      const claimed = positionResults?.[index * 2 + 1];
      return {
        ...deal,
        userInvestment: investment?.status === "success" && typeof investment.result === "bigint" ? investment.result : 0n,
        claimed: claimed?.status === "success" && claimed.result === true,
      };
    });
  }, [live, chainDeals, positionResults]);

  const ownerAddress = typeof owner === "string" ? (owner as `0x${string}`) : undefined;
  const isOwner = Boolean(address && ownerAddress && address.toLowerCase() === ownerAddress.toLowerCase());

  return {
    deals,
    mode: (live ? "live" : "mock") as DataMode,
    reason,
    isLoading: live && (countLoading || (total > 0 && dealsLoading)),
    positionsLoading: live && positionsLoading,
    isError: live && isError,
    totalVolume: live ? (typeof volume === "bigint" ? volume : 0n) : MOCK_VOLUME,
    owner: ownerAddress,
    isOwner,
    onSepolia,
    isConnected,
    address,
    contractsReady,
  };
}
