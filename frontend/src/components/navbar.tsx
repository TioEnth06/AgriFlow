"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useAccount, usePublicClient, useSwitchChain, useWriteContract } from "wagmi";
import { arbitrumSepolia } from "wagmi/chains";
import { Button } from "@/components/ui/button";
import { mockUsdcAbi } from "@/lib/abi";
import { contractsReady, FAUCET_AMOUNT, usdcAddress } from "@/lib/contracts";
import { txMessage } from "@/lib/format";
import { cn } from "@/lib/utils";

const APP_TABS = [
  { href: "/app", label: "Pool Marketplace", id: "marketplace" },
  { href: "/app?tab=portfolio", label: "Portfolio", id: "portfolio" },
] as const;

export function Navbar() {
  return (
    <Suspense fallback={<NavbarShell />}>
      <NavbarContent />
    </Suspense>
  );
}

function NavbarShell({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex min-h-[var(--header-height)] w-full max-w-6xl flex-wrap items-center gap-3 px-4 py-2">
        {children}
      </div>
    </header>
  );
}

function NavbarContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { address, chainId, isConnected } = useAccount();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();
  const [minting, setMinting] = useState(false);

  useEffect(() => setMounted(true), []);

  const onSepolia = chainId === arbitrumSepolia.id;
  const canMint = Boolean(isConnected && onSepolia && contractsReady && usdcAddress && address);
  const onAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const onAppSurface = pathname === "/app" || pathname.startsWith("/app/") || pathname.startsWith("/deal/");
  const activeTab = pathname === "/app" && searchParams.get("tab") === "portfolio" ? "portfolio" : pathname === "/app" ? "marketplace" : null;

  async function mintFaucet() {
    if (!address || !usdcAddress || !publicClient) return;
    setMinting(true);
    try {
      const hash = await writeContractAsync({
        address: usdcAddress,
        abi: mockUsdcAbi,
        functionName: "mint",
        args: [address, FAUCET_AMOUNT],
      });
      await publicClient.waitForTransactionReceipt({ hash });
      await queryClient.invalidateQueries();
      toast.success("Minted 10,000 Test USDC");
    } catch (error) {
      toast.error(txMessage(error));
    } finally {
      setMinting(false);
    }
  }

  return (
    <NavbarShell>
      <Link href="/" className="mr-2 flex items-center gap-2 transition-opacity duration-200 hover:opacity-90">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">
          A
        </span>
        <span className="text-sm font-semibold tracking-tight">AgriFlow Protocol</span>
      </Link>

      <nav className="flex flex-1 items-center gap-2">
        {onAdmin ? (
          <Link
            href="/app"
            className="cursor-pointer rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground"
          >
            Back to App
          </Link>
        ) : null}

        {onAppSurface ? (
          <div
            role="tablist"
            aria-label="App sections"
            className="flex w-full max-w-md gap-1 rounded-lg border border-border bg-muted/40 p-1 sm:w-fit"
          >
            {APP_TABS.map((item) => {
              const selected = activeTab === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  role="tab"
                  aria-selected={selected}
                  id={`tab-${item.id}`}
                  className={cn(
                    "min-h-9 flex-1 cursor-pointer rounded-md px-3 py-1.5 text-center text-sm font-medium transition-colors duration-200 sm:flex-none sm:px-4",
                    selected
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        ) : null}
      </nav>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {isConnected && !onSepolia ? (
          <Button
            variant="outline"
            size="sm"
            disabled={isSwitching}
            onClick={() => switchChain({ chainId: arbitrumSepolia.id })}
          >
            Switch to Arbitrum Sepolia
          </Button>
        ) : null}

        <Button variant="outline" size="sm" disabled={!canMint || minting} onClick={mintFaucet}>
          {minting ? "Minting…" : "Get 10,000 Test USDC"}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          aria-label="Toggle color theme"
          onClick={() => setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark")}
        >
          {mounted && resolvedTheme === "light" ? <Moon /> : <Sun />}
        </Button>

        <ConnectButton chainStatus="none" showBalance={false} accountStatus="address" />
      </div>
    </NavbarShell>
  );
}
