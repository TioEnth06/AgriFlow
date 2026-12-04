"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useAccount, usePublicClient, useSwitchChain, useWriteContract } from "wagmi";
import { arbitrumSepolia } from "wagmi/chains";
import { Button } from "@/components/ui/button";
import { mockUsdcAbi } from "@/lib/abi";
import { usePersona } from "@/components/persona-provider";
import { contractsReady, FAUCET_AMOUNT, usdcAddress } from "@/lib/contracts";
import { txMessage } from "@/lib/format";
import { PERSONAS, type PersonaId } from "@/lib/personas";
import { cn } from "@/lib/utils";

const linksByPersona: Record<PersonaId, { href: string; label: string }[]> = {
  lp: [
    { href: "/", label: "Marketplace" },
    { href: "/portfolio", label: "Portfolio" },
  ],
  operator: [
    { href: "/", label: "Pools" },
    { href: "/admin", label: "Operator" },
  ],
};

export function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { address, chainId, isConnected } = useAccount();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();
  const [minting, setMinting] = useState(false);
  const { persona, setPersona } = usePersona();
  const links = linksByPersona[persona.id];

  useEffect(() => setMounted(true), []);

  const onSepolia = chainId === arbitrumSepolia.id;
  const canMint = Boolean(isConnected && onSepolia && contractsReady && usdcAddress && address);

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
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <Link href="/" className="mr-2 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">
            A
          </span>
          <span className="text-sm font-semibold tracking-tight">AgriFlow Protocol</span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground",
                  active && "bg-accent text-foreground"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <label className="sr-only" htmlFor="persona-switch">
            View as
          </label>
          <select
            id="persona-switch"
            className="h-9 max-w-[14rem] rounded-md border border-input bg-background px-2 text-sm"
            value={persona.id}
            onChange={(event) => setPersona(event.target.value as PersonaId)}
          >
            {PERSONAS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.role}
              </option>
            ))}
          </select>
          {isConnected && !onSepolia ? (
            <Button
              variant="outline"
              size="sm"
              disabled={isSwitching}
              onClick={() => switchChain({ chainId: arbitrumSepolia.id })}
            >
              Switch to Arbitrum Sepolia
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
              <span className={cn("h-1.5 w-1.5 rounded-full", onSepolia ? "bg-emerald-500" : "bg-muted-foreground")} />
              Arbitrum Sepolia
            </span>
          )}

          {persona.id === "lp" || persona.id === "operator" ? (
            <Button variant="outline" size="sm" disabled={!canMint || minting} onClick={mintFaucet}>
              {minting ? "Minting…" : "Get 10,000 Test USDC"}
            </Button>
          ) : null}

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
      </div>
    </header>
  );
}
