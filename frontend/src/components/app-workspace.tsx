"use client";

import { useSearchParams } from "next/navigation";
import { Marketplace } from "@/components/marketplace";
import { Portfolio } from "@/components/portfolio";

export function AppWorkspace() {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") === "portfolio" ? "portfolio" : "marketplace";

  return (
    <div role="tabpanel" aria-labelledby={`tab-${tab}`}>
      {tab === "marketplace" ? <Marketplace /> : <Portfolio poolsHref="/app" />}
    </div>
  );
}
