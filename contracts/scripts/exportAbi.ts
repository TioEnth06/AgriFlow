import { writeAbis, writeDeployment } from "./writeFrontend";
import fs from "fs";
import path from "path";

const deployedPath = path.join(__dirname, "../../frontend/src/lib/deployed.ts");

writeAbis();

if (!fs.existsSync(deployedPath)) {
  writeDeployment({
    chainId: 421614,
    usdc: "0x0000000000000000000000000000000000000000",
    vault: "0x0000000000000000000000000000000000000000",
  });
}

console.log("Exported contract ABIs to frontend/src/lib/abi.ts");
