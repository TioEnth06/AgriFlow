import { TRADE_DOMESTIC, TRADE_EXPORT, type Deal } from "@/lib/deals";

const USDC = 1_000_000n;

export const MOCK_VOLUME = 1_200_000n * USDC;

export const MOCK_DEALS: Deal[] = [
  {
    id: 0,
    name: "Domestic Feedmill Corn Supply — Batch #01",
    commodity: "Feedmill Corn",
    tradeType: TRADE_DOMESTIC,
    targetAmount: 75_000n * USDC,
    raisedAmount: 48_000n * USDC,
    yieldBps: 200,
    durationDays: 10,
    status: 0,
    ipfsDocHash: "ipfs://QmAgriFlowDemoCornFactoryPO",
    createdAt: 1764547200,
    userInvestment: 20_000n * USDC,
    claimed: false,
  },
  {
    id: 1,
    name: "Robusta Coffee Export — Batch #02",
    commodity: "Robusta Coffee",
    tradeType: TRADE_EXPORT,
    targetAmount: 150_000n * USDC,
    raisedAmount: 150_000n * USDC,
    yieldBps: 320,
    durationDays: 18,
    status: 3,
    ipfsDocHash: "ipfs://QmAgriFlowDemoCoffeeOfftakeBL",
    createdAt: 1763942400,
    userInvestment: 0n,
    claimed: false,
  },
];
