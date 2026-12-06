import solc from "solc";
import fs from "fs";

const src = fs.readFileSync("contracts/TipJar.sol", "utf8");
const input = {
  language: "Solidity",
  sources: { "TipJar.sol": { content: src } },
  settings: { optimizer: { enabled: true, runs: 200 }, outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } },
};
const out = JSON.parse(solc.compile(JSON.stringify(input)));
if (out.errors) {
  for (const e of out.errors) console.log(e.severity + ":", e.formattedMessage);
  if (out.errors.some((e) => e.severity === "error")) process.exit(1);
}
const c = out.contracts["TipJar.sol"]["TapeTipJar"];
fs.mkdirSync("build", { recursive: true });
fs.writeFileSync("build/TipJar.abi.json", JSON.stringify(c.abi, null, 2));
fs.writeFileSync("build/TipJar.bytecode.txt", "0x" + c.evm.bytecode.object);
console.log("compiled OK — bytecode bytes:", c.evm.bytecode.object.length / 2, "| abi entries:", c.abi.length);
