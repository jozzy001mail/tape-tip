import { ethers } from "ethers";
const RPC = "https://xlayerrpc.okx.com";
const provider = new ethers.JsonRpcProvider(RPC);
const PROCESSOR = "0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF"; // Cerebr public processor
const FACTORY = "0x1f09daefa827f02cbb40967cc91b259763760761";
const abi = ["function eval(uint256 circuitId, bytes calldata inputs) external view returns (bytes memory)"];
const c = new ethers.Contract(PROCESSOR, abi, provider);
console.log("chain:", await provider.getNetwork().then(n=>n.chainId));
console.log("processor code bytes:", (await provider.getCode(PROCESSOR)).length);
console.log("factory code bytes:", (await provider.getCode(FACTORY)).length);
for (const [label, hex] of [["bits 11 (AND->1)", "0x03"], ["bits 01 (AND->0)", "0x01"], ["bits 10 (AND->0)", "0x02"], ["bits 00 (AND->0)", "0x00"]]) {
  try {
    const out = await c.eval(1, hex);
    console.log(label, "->", out);
  } catch (e) { console.log(label, "ERROR:", e.message.slice(0,200)); }
}
