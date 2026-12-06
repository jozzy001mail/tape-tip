import { ethers } from "ethers";
import fs from "fs";
const addr = fs.readFileSync("deployer-address.txt", "utf8").trim();
const p = new ethers.JsonRpcProvider("https://testrpc.xlayer.tech/terigon");
console.log("testnet chain:", await p.getNetwork().then(n => n.chainId));
console.log("deployer", addr, "balance:", ethers.formatEther(await p.getBalance(addr)), "testnet OKB");
