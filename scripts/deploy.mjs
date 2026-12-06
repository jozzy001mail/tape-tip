import { ethers } from "ethers";
import fs from "fs";

// Deploys TapeTipJar to X Layer testnet (chain 1952).
// Needs testnet OKB in the deployer wallet: claim 0.2 OKB at
// https://web3.okx.com/xlayer/faucet for the address in deployer-address.txt
// Usage: node scripts/deploy.mjs
const RPC = "https://testrpc.xlayer.tech/terigon";
const key = JSON.parse(fs.readFileSync("deployer-key.json", "utf8"));
const provider = new ethers.JsonRpcProvider(RPC);
const wallet = new ethers.Wallet(key.privateKey, provider);
const bal = await provider.getBalance(wallet.address);
console.log("deployer:", wallet.address, "| balance:", ethers.formatEther(bal), "testnet OKB");
if (bal === 0n) {
  console.log("FUNDING NEEDED: claim 0.2 testnet OKB at https://web3.okx.com/xlayer/faucet");
  process.exit(2);
}
const abi = JSON.parse(fs.readFileSync("build/TipJar.abi.json", "utf8"));
const bytecode = fs.readFileSync("build/TipJar.bytecode.txt", "utf8").trim();
const factory = new ethers.ContractFactory(abi, bytecode, wallet);
const contract = await factory.deploy();
console.log("deploy tx:", contract.deploymentTransaction().hash);
await contract.waitForDeployment();
const addr = await contract.getAddress();
console.log("TapeTipJar deployed at:", addr);
console.log("explorer: https://www.oklink.com/xlayer-test/address/" + addr);
fs.writeFileSync("build/deployed-testnet.json", JSON.stringify({ address: addr, chainId: 1952, tx: contract.deploymentTransaction().hash }, null, 2));
