# AgriFlow Protocol

Onchain agricultural trade finance MVP for Arbitrum Sepolia. Operators open short-cycle commodity pools. Liquidity providers deposit Mock USDC and claim principal plus a fixed yield after the buyer settles.

## Layout

- `contracts/` — Hardhat, Solidity 0.8.24, OpenZeppelin
- `frontend/` — Next.js 14, Tailwind, shadcn/ui, wagmi, RainbowKit

## Prerequisites

- Node.js 20 or newer
- An Arbitrum Sepolia RPC URL and a deployer key with testnet ETH, when you are ready to deploy
- A WalletConnect project id, for the wallet modal QR code

## Contracts

```bash
cd contracts
npm install
npx hardhat test
```

Copy `contracts/.env.example` to `contracts/.env` and set:

```
ARBITRUM_SEPOLIA_RPC_URL=https://sepolia-rollup.arbitrum.io/rpc
DEPLOYER_PRIVATE_KEY=0x...
```

Deploy Mock USDC and the vault. The script writes ABIs and addresses into `frontend/src/lib/abi.ts`, `frontend/src/lib/deployed.ts`, and `contracts/deployments/arbitrum-sepolia.json`.

```bash
npx hardhat run scripts/deploy.ts --network arbitrumSepolia
```

`MockUSDC.mint` is public so the app faucet can issue test funds. `AgriTradeVault` is owned by the deployer. Only that wallet can create deals, advance milestones, and settle.

## Vercel

The website deploys from `frontend/`. Contracts stay on Arbitrum Sepolia. Do not put `DEPLOYER_PRIVATE_KEY` in Vercel.

1. Deploy the contracts with the command above.
2. Create a Vercel project with the root directory set to `frontend`.
3. Set these production environment variables, then redeploy:

```
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=
NEXT_PUBLIC_USDC_ADDRESS=
NEXT_PUBLIC_VAULT_ADDRESS=
```

From a logged-in Vercel CLI, a preview deploy is:

```bash
cd frontend
npx vercel deploy --yes
```

## Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Optional overrides in `frontend/.env.local`:

```
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=
NEXT_PUBLIC_USDC_ADDRESS=
NEXT_PUBLIC_VAULT_ADDRESS=
```

If those addresses are unset, or the wallet is disconnected, the marketplace, deal tracker, and portfolio render sample pools. Invest, faucet, claim, and admin writes stay off until a wallet is connected to Arbitrum Sepolia and the vault address is set.

## Demo path

1. Connect the operator wallet and open Admin. Create a pool (7–21 days, yield up to 10%).
2. From a lender wallet, mint 10,000 Test USDC, approve, and invest while the deal is in Funding.
3. As the operator, advance milestones one step: cash paid to farmers, processing and inspection, bill of lading.
4. Mint the settlement amount if needed, then approve and settle. The contract pulls principal plus yield.
5. The lender claims principal and yield from Portfolio.
