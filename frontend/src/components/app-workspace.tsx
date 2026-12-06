"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Marketplace } from "@/components/marketplace";
import { Portfolio } from "@/components/portfolio";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "marketplace", label: "Pool Marketplace" },
  { id: "portfolio", label: "Portfolio" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function isTabId(value: string | null): value is TabId {
  return value === "marketplace" || value === "portfolio";
}

export function AppWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: TabId = isTabId(rawTab) ? rawTab : "marketplace";

  const setTab = useCallback(
    (next: TabId) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === "marketplace") params.delete("tab");
      else params.set("tab", next);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="App sections"
        className="flex w-full gap-1 rounded-lg border border-border bg-muted/40 p-1 sm:w-fit"
      >
        {TABS.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              id={`tab-${item.id}`}
              className={cn(
                "min-h-10 flex-1 cursor-pointer rounded-md px-4 py-2 text-sm font-medium transition-colors duration-200 sm:flex-none",
                selected
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
              )}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "marketplace" ? <Marketplace /> : <Portfolio poolsHref="/app" />}
      </div>
    </div>
  );
}
