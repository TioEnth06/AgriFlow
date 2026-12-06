import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Shield, FileCheck2, Landmark } from "lucide-react";

const ANCHORS = [
  { href: "#problem", label: "The Problem" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#compliance", label: "Risk & Compliance" },
] as const;

const TRACTION = [
  {
    value: "$50K – $1M+",
    label: "Verified Deal Ticket Size",
    detail: "Backed by active agricultural trading operations",
  },
  {
    value: "7 – 21 Days",
    label: "Fast Capital Velocity",
    detail: "Short-duration cycles from raw material to delivery",
  },
  {
    value: "100% Cash",
    label: "Upfront Farmer Payment",
    detail: "Disbursed via compliant local fiat rails",
  },
  {
    value: "PO-Backed",
    label: "Offtake Secured",
    detail: "Domestic factory GRN/BAST & export FOB/LC contracts",
  },
] as const;

const BOTTLENECKS = [
  "High global and domestic factory demand remains unfulfilled due to working capital constraints.",
  "Farmers and local cooperatives require 100% cash upfront at harvest/collection.",
  "Raw materials require 7–21 days of sorting, drying, and processing before shipment.",
  "Buyers pay upon delivery (Factory GRN) or shipment (Export FOB/LC), creating a severe liquidity gap.",
] as const;

const SOLUTIONS = [
  {
    title: "Short-Term USDC Vaults",
    body: "Liquidity providers fund curated, PO-backed trade pools on Arbitrum.",
  },
  {
    title: "Compliant Local Off-Ramp",
    body: "USDC is converted via IDRX or regulated local exchanges to pay farmers cash immediately.",
  },
  {
    title: "Verifiable Milestones",
    body: "Supply chain progress (cash disbursement, QC, delivery proof) is logged onchain.",
  },
  {
    title: "Automated Real Yield",
    body: "Buyer settlement repays pool principal plus fixed real-world yield at maturity.",
  },
] as const;

const STEPS = [
  {
    step: "01",
    title: "Offtake Contract Verification",
    body: "Verified domestic factories or international export buyers issue binding Purchase Orders (PO/LOI) for processed commodities.",
  },
  {
    step: "02",
    title: "Onchain USDC Liquidity Pooling",
    body: "Liquidity providers deposit USDC into deal-specific Arbitrum smart contract vaults with transparent terms and fixed yield.",
  },
  {
    step: "03",
    title: "Instant Cash to Farmers",
    body: "Funds are converted via compliant local rails (IDRX / regulated CEX) to pay farmers 100% cash upfront for raw materials.",
  },
  {
    step: "04",
    title: "Proof of Delivery & Yield Settlement",
    body: "Upon processing (7–21 days) and verified Proof of Delivery (Factory GRN/BAST or Export Bill of Lading), buyer payment settles the vault, returning principal + yield to LPs.",
  },
] as const;

const SAFEGUARDS = [
  {
    icon: Landmark,
    title: "Curated Originator Model",
    body: "Every trade pool is vetted, structured, and operationally managed end-to-end by AgriFlow's experienced commodity trading team.",
  },
  {
    icon: Shield,
    title: "Regulatory-Compliant Rails",
    body: "Fiat-to-stablecoin conversions utilize licensed local infrastructure (IDRX and regulated exchanges) for full auditability.",
  },
  {
    icon: FileCheck2,
    title: "Onchain Proof of Delivery",
    body: "Every milestone—from farmer cash disbursement to Factory Goods Receipt Notes (GRN) or Bills of Lading (BL)—is anchored on Arbitrum.",
  },
] as const;

export function LandingPage() {
  return (
    <div className="relative overflow-x-hidden bg-[hsl(222_47%_6%)] text-[hsl(210_20%_96%)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.18),_transparent_55%),linear-gradient(to_bottom,_transparent,_rgba(2,6,23,0.65))]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(148,163,184,0.35)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.35)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />

      <header className="sticky top-0 z-50 border-b border-white/10 bg-[hsl(222_47%_6%/0.85)] backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-600 text-sm font-semibold text-white">
              A
            </span>
            <span className="text-sm font-semibold tracking-tight">AgriFlow Protocol</span>
            <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-emerald-300 sm:inline">
              Built on Arbitrum
            </span>
          </Link>

          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {ANCHORS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="cursor-pointer rounded-md px-3 py-2 text-sm text-slate-300 transition-colors duration-200 hover:bg-white/5 hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto">
            <Link
              href="/app"
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:bg-emerald-500"
            >
              Launch App
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-16 sm:pt-24">
          <div className="max-w-3xl space-y-6">
            <p className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
              Real-World Agricultural Trade Finance on Arbitrum
            </p>
            <h1 className="text-balance text-4xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.08]">
              Unlocking Agricultural Supply Chains with Instant Onchain Liquidity.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              We bridge the 7–21 day cash gap between local farmers who require 100% upfront cash and verified
              domestic factories or export buyers paying upon delivery—powered by programmable USDC escrow vaults.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/app"
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-emerald-500"
              >
                Launch App
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white/10"
              >
                Explore How It Works
              </a>
            </div>
          </div>
        </section>

        <section className="relative mx-auto w-full max-w-6xl px-4 pb-20">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TRACTION.map((item) => (
                <div
                key={item.label}
                className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-colors duration-200 hover:border-emerald-500/25"
              >
                <p className="font-mono text-2xl font-semibold tracking-tight text-white">{item.value}</p>
                <p className="mt-2 text-sm font-medium text-emerald-300">{item.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="problem" className="relative scroll-mt-24 border-y border-white/10 bg-black/20 py-20">
          <div className="mx-auto w-full max-w-6xl px-4">
            <div className="mb-10 max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">The Problem</p>
              <h2 className="text-3xl font-semibold tracking-tight text-white">Cash-gap bottleneck vs onchain solution</h2>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <article className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-6 sm:p-8">
                <h3 className="text-xl font-semibold text-white">The Cash-Gap Bottleneck</h3>
                <ul className="mt-5 space-y-4">
                  {BOTTLENECKS.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-slate-300">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
              <article className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-6 sm:p-8">
                <h3 className="text-xl font-semibold text-white">The AgriFlow Onchain Solution</h3>
                <ul className="mt-5 space-y-4">
                  {SOLUTIONS.map((item) => (
                    <li key={item.title} className="flex gap-3 text-sm leading-relaxed text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>
                        <span className="font-medium text-white">{item.title}: </span>
                        {item.body}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="relative scroll-mt-24 py-20">
          <div className="mx-auto w-full max-w-6xl px-4">
            <div className="mb-10 max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">How It Works</p>
              <h2 className="text-3xl font-semibold tracking-tight text-white">4-step capital flow</h2>
              <p className="text-sm text-slate-400 sm:text-base">
                From verified offtake to farmer cash and buyer settlement—fully visible on Arbitrum.
              </p>
            </div>
            <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {STEPS.map((item) => (
                <li
                  key={item.step}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-emerald-500/30 hover:bg-emerald-500/[0.05]"
                >
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                    Step {item.step}
                  </p>
                  <h3 className="mt-3 text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">{item.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="compliance" className="relative scroll-mt-24 border-y border-white/10 bg-black/20 py-20">
          <div className="mx-auto w-full max-w-6xl px-4">
            <div className="mb-10 max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">Risk & Compliance</p>
              <h2 className="text-3xl font-semibold tracking-tight text-white">Institutional safeguards</h2>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              {SAFEGUARDS.map((item) => (
                <article key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <item.icon className="h-5 w-5 text-emerald-400" />
                  <h3 className="mt-4 text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">{item.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="relative py-20">
          <div className="mx-auto w-full max-w-6xl px-4">
            <div className="overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600/20 via-slate-900 to-slate-950 p-8 sm:p-12">
              <div className="max-w-2xl space-y-4">
                <h2 className="text-3xl font-semibold tracking-tight text-white">
                  Experience Onchain Agricultural Trade Finance
                </h2>
                <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                  Test our live smart contract vaults on Arbitrum Sepolia using instant testnet USDC.
                </p>
                <Link
                  href="/app"
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-emerald-500"
                >
                  Launch App
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-400">AgriFlow Protocol © 2026 • Built on Arbitrum</p>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/app" className="text-slate-300 transition-colors hover:text-white">
              Launch App
            </Link>
            <a
              href="https://sepolia.arbiscan.io"
              target="_blank"
              rel="noreferrer"
              className="text-slate-300 transition-colors hover:text-white"
            >
              Smart Contracts
            </a>
            <a
              href="https://github.com/TioEnth06/AgriFlow"
              target="_blank"
              rel="noreferrer"
              className="text-slate-300 transition-colors hover:text-white"
            >
              GitHub
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              className="text-slate-300 transition-colors hover:text-white"
            >
              X
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
