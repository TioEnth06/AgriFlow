import type { Metadata } from "next";
import { Suspense } from "react";
import { AppWorkspace } from "@/components/app-workspace";

export const metadata: Metadata = {
  title: "App",
};

export default function AppPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading app…</p>}>
      <AppWorkspace />
    </Suspense>
  );
}
