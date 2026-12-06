import { ethers } from "ethers";
import fs from "fs";
const w = ethers.Wallet.createRandom();
fs.writeFileSync("deployer-address.txt", w.address + "\n");
fs.writeFileSync("deployer-key.json", JSON.stringify({ address: w.address, privateKey: w.privateKey }, null, 2));
fs.chmodSync("deployer-key.json", 0o600);
console.log("deployer:", w.address);
