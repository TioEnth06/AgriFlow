"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/navbar";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === "/";

  if (isLanding) {
    return <div className="min-h-screen">{children}</div>;
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8">{children}</main>
    </>
  );
}
