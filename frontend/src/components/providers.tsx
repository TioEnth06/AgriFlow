"use client";

import { useState } from "react";
import { RainbowKitProvider, darkTheme, lightTheme } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "next-themes";
import { WagmiProvider } from "wagmi";
import { Toaster } from "sonner";
import { PersonaProvider } from "@/components/persona-provider";
import { wagmiConfig } from "@/lib/wagmi";

const emerald = "#047857";

function WalletProviders({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const theme =
    resolvedTheme === "light"
      ? lightTheme({ accentColor: emerald, borderRadius: "medium" })
      : darkTheme({ accentColor: "#34d399", accentColorForeground: "#022c22", borderRadius: "medium" });

  return (
    <RainbowKitProvider theme={theme}>
      {children}
      <Toaster richColors position="top-right" theme={resolvedTheme === "light" ? "light" : "dark"} />
    </RainbowKitProvider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
      })
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <PersonaProvider>
        <WagmiProvider config={wagmiConfig}>
          <QueryClientProvider client={queryClient}>
            <WalletProviders>{children}</WalletProviders>
          </QueryClientProvider>
        </WagmiProvider>
      </PersonaProvider>
    </ThemeProvider>
  );
}
