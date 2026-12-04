import type { Metadata } from "next";
import localFont from "next/font/local";
import "@rainbow-me/rainbowkit/styles.css";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { Providers } from "@/components/providers";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: {
    default: "AgriFlow Protocol",
    template: "%s · AgriFlow Protocol",
  },
  description: "Onchain agricultural trade finance on Arbitrum Sepolia. Fund short-cycle commodity pools and earn a fixed yield at buyer settlement.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-background font-sans text-foreground antialiased`}>
        <Providers>
          <Navbar />
          <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
