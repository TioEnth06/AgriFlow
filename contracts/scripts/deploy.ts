import { ethers, network } from "hardhat";
import { writeAbis, writeDeployment } from "./writeFrontend";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Deploying from ${deployer.address} on ${network.name} (chain ${network.config.chainId})`);

  const usdc = await ethers.deployContract("MockUSDC");
  await usdc.waitForDeployment();
  const usdcAddress = await usdc.getAddress();

  const vault = await ethers.deployContract("AgriTradeVault", [usdcAddress]);
  await vault.waitForDeployment();
  const vaultAddress = await vault.getAddress();

  const addresses = {
    chainId: Number(network.config.chainId ?? 0),
    usdc: usdcAddress,
    vault: vaultAddress,
  };

  writeAbis();
  writeDeployment(addresses);

  console.log("MockUSDC:", usdcAddress);
  console.log("AgriTradeVault:", vaultAddress);
  console.log("Wrote frontend/src/lib/abi.ts, frontend/src/lib/deployed.ts, and contracts/deployments/");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
