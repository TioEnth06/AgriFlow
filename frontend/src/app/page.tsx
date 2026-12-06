import type { Metadata } from "next";
import { LandingPage } from "@/components/landing-page";

export const metadata: Metadata = {
  title: "AgriFlow Protocol",
  description:
    "Unlocking agricultural supply chains with instant onchain liquidity. PO-backed USDC trade finance vaults on Arbitrum.",
};

export default function HomePage() {
  return <LandingPage />;
}
