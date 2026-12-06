/* TapeTip — front-end logic.
 * TapeOut gate: live eval() against the Cerebr public AND processor
 * (circuit #1) on X Layer mainnet, chain 196, via public RPC.
 * Settlement: X Layer testnet (chain 1952) native transfer today;
 * TapeTipJar contract once deployed (set TIPJAR_ADDRESS below).
 */
const TAPEOUT_PROCESSOR = "0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF";
const TAPEOUT_FACTORY = "0x1f09daefa827f02cbb40967cc91b259763760761";
const CIRCUIT_ID = 1;
const MAINNET_RPC = "https://xlayerrpc.okx.com";
const TESTNET_CHAIN_ID = 1952;
const TESTNET_RPC = "https://testrpc.xlayer.tech/terigon";
const TIPJAR_ADDRESS = null; // set after `node scripts/deploy.mjs` — app auto-switches
const TIPJAR_ABI = [
  "function tip(uint256 linkId, bytes1 tapeOutVerdict) external payable",
  "function createLink(uint256 minTip, uint256 maxTip, uint256 dailyBudget, string calldata name) external returns (uint256)",
];
const EVAL_ABI = ["function eval(uint256 circuitId, bytes calldata inputs) external view returns (bytes memory)"];
const $ = (id) => document.getElementById(id);

const mainnet = new ethers.JsonRpcProvider(MAINNET_RPC);
const tapeOut = new ethers.Contract(TAPEOUT_PROCESSOR, EVAL_ABI, mainnet);

let account = null;
let lastEval = null; // {inputsHex, outputHex, amountOk, consentOk, passed}

function parseLink() {
  const h = location.hash.replace(/^#\/?/, "");
  const q = new URLSearchParams(h.startsWith("tip?") ? h.slice(4) : h);
  return {
    to: q.get("to") || "",
    name: q.get("name") || "Creator",
    min: parseFloat(q.get("min") || "0.01"),
    max: parseFloat(q.get("max") || "1"),
    budget: parseFloat(q.get("budget") || "5"),
  };
}

function renderLinkInfo() {
  const l = parseLink();
  if (l.to) {
    $("linkInfo").innerHTML = `Tipping <b>${esc(l.name)}</b> <span class="addr">${esc(l.to)}</span> · min ${l.min} OKB · max ${l.max} OKB · daily cap ${l.budget} OKB (testnet)`;
    $("minTip").value = l.min; $("maxTip").value = l.max;
  } else {
    $("linkInfo").innerHTML = `No link opened — showing a demo creator. Create your own link below, or open a shared TapeTip link.`;
    $("minTip").value = 0.01; $("maxTip").value = 1;
  }
}
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

async function runTruthTable() {
  $("truthStatus").textContent = "Calling eval() on X Layer mainnet…";
  const rows = [];
  const t0 = performance.now();
  for (const bits of [0, 1, 2, 3]) {
    const input = "0x" + bits.toString(16).padStart(2, "0");
    try {
      const out = await tapeOut.eval(CIRCUIT_ID, input);
      rows.push({ bits, input, out, ok: out === "0x01" });
    } catch (e) { rows.push({ bits, input, out: "error: " + e.message.slice(0, 80), ok: false }); }
  }
  const ms = Math.round(performance.now() - t0);
  $("truthOut").innerHTML =
    `<table><tr><th>bit1 consent</th><th>bit0 amount OK</th><th>inputs</th><th>eval() output</th><th>AND</th></tr>` +
    rows.map((r) => `<tr><td>${(r.bits >> 1) & 1}</td><td>${r.bits & 1}</td><td class="mono">${r.input}</td><td class="mono">${esc(r.out)}</td><td class="${r.ok ? "ok" : "mut"}">${r.ok ? "PASS ✓" : "—"}</td></tr>`).join("") +
    `</table><p class="mut" style="font-size:13px">4 live calls to ${esc(TAPEOUT_PROCESSOR)} · ${ms} ms total · X Layer mainnet block explorer: <a href="https://www.oklink.com/xlayer/address/${TAPEOUT_PROCESSOR}" target="_blank" rel="noopener">OKLink ↗</a></p>`;
  $("truthStatus").textContent = "Live — evaluated just now against the on-chain circuit.";
}

async function checkCircuit() {
  const amount = parseFloat($("amount").value);
  const min = parseFloat($("minTip").value), max = parseFloat($("maxTip").value);
  const consent = $("consent").checked;
  if (!isFinite(amount) || amount <= 0) { $("gateOut").innerHTML = `<span class="bad">Enter an amount first.</span>`; return null; }
  const amountOk = amount >= min && amount <= max;
  const bits = (consent ? 2 : 0) | (amountOk ? 1 : 0);
  const inputHex = "0x" + bits.toString(16).padStart(2, "0");
  $("gateOut").innerHTML = `<span class="mut">Calling eval(${CIRCUIT_ID}, ${inputHex}) on the TapeOut processor…</span>`;
  try {
    const out = await tapeOut.eval(CIRCUIT_ID, inputHex);
    const passed = out === "0x01";
    lastEval = { inputHex, outputHex: out, amountOk, consentOk: consent, passed };
    $("gateOut").innerHTML =
      `<div>bit0 amount OK ( ${amount} within ${min}–${max} OKB ): <b>${amountOk ? "1" : "0"}</b> · bit1 confirmed: <b>${consent ? "1" : "0"}</b></div>` +
      `<div>inputs <span class="mono">${inputHex}</span> → eval() returned <span class="mono">${out}</span></div>` +
      (passed
        ? `<div class="ok" style="margin-top:6px">✓ CIRCUIT PASSED — the tip may proceed.</div>`
        : `<div class="bad" style="margin-top:6px">✗ CIRCUIT REJECTED — ${!amountOk ? `amount must be between ${min} and ${max} OKB.` : ""} ${!consent ? "tick the confirmation box." : ""} No money moves.</div>`);
    $("tipBtn").disabled = !passed;
    return lastEval;
  } catch (e) {
    $("gateOut").innerHTML = `<span class="bad">eval() call failed: ${esc(e.message.slice(0, 160))}</span>`;
    return null;
  }
}

async function ensureTestnet() {
  if (!window.ethereum) throw new Error("No EVM wallet found. Install MetaMask or OKX Wallet.");
  const chainHex = "0x" + TESTNET_CHAIN_ID.toString(16);
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: chainHex }] });
  } catch (e) {
    if (e.code === 4902) {
      await window.ethereum.request({ method: "wallet_addEthereumChain", params: [{ chainId: chainHex, chainName: "X Layer Testnet", nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 }, rpcUrls: [TESTNET_RPC], blockExplorerUrls: ["https://www.oklink.com/xlayer-test"] }] });
    } else throw e;
  }
}

async function sendTip() {
  const l = parseLink();
  const to = l.to || "0x1e6eAc33146B0230D2f541E0D86E95D160B71716"; // demo creator = project deployer
  const amount = parseFloat($("amount").value);
  if (!lastEval || !lastEval.passed) { const ev = await checkCircuit(); if (!ev || !ev.passed) return; }
  $("tipOut").innerHTML = `<span class="mut">Waiting for wallet… switch to X Layer testnet (1952) if asked.</span>`;
  try {
    await ensureTestnet();
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.signer();
    const value = ethers.parseEther(String(amount));
    let tx;
    if (TIPJAR_ADDRESS) {
      const jar = new ethers.Contract(TIPJAR_ADDRESS, TIPJAR_ABI, signer);
      tx = await jar.tip(0, lastEval.outputHex, { value });
    } else {
      tx = await signer.sendTransaction({ to, value });
    }
    $("tipOut").innerHTML = `<span class="mut">Sent — waiting for confirmation… <span class="mono">${tx.hash}</span></span>`;
    const rc = await tx.wait();
    saveReceipt({ to, name: l.name || "Demo creator", amount, tx: tx.hash, eval: lastEval, block: rc.blockNumber });
    $("tipOut").innerHTML =
      `<div class="ok">✓ Tip confirmed in block ${rc.blockNumber} on X Layer testnet.</div>` +
      `<div>Tx: <a class="mono" href="https://www.oklink.com/xlayer-test/tx/${tx.hash}" target="_blank" rel="noopener">${tx.hash}</a></div>` +
      `<div class="mut" style="font-size:13px">Circuit verdict recorded: inputs <span class="mono">${lastEval.inputHex}</span> → <span class="mono">${lastEval.outputHex}</span> from processor <span class="addr">${TAPEOUT_PROCESSOR}</span>, circuit #1.</div>`;
    renderLog();
  } catch (e) {
    $("tipOut").innerHTML = `<span class="bad">Tip failed: ${esc((e.reason || e.message || String(e)).slice(0, 200))}</span>`;
  }
}

function saveReceipt(r) {
  const list = JSON.parse(localStorage.getItem("tapetip_receipts") || "[]");
  list.unshift({ ...r, at: new Date().toISOString() });
  localStorage.setItem("tapetip_receipts", JSON.stringify(list.slice(0, 20)));
}
function renderLog() {
  const links = JSON.parse(localStorage.getItem("tapetip_links") || "[]");
  const receipts = JSON.parse(localStorage.getItem("tapetip_receipts") || "[]");
  $("log").innerHTML =
    links.map((l) => `<li>🔗 ${esc(l.name)} — <a href="${esc(l.url)}">${esc(l.url.slice(0, 80))}…</a></li>`).join("") +
    receipts.map((r) => `<li>💸 ${r.amount} OKB → ${esc(r.name)} · <a href="https://www.oklink.com/xlayer-test/tx/${r.tx}" target="_blank" rel="noopener">tx ↗</a> · circuit ${esc(r.eval.outputHex)}</li>`).join("") ||
    `<li>No links or tips yet on this device.</li>`;
}

function makeLink() {
  const to = $("creatorAddr").value.trim() || account || "";
  if (!ethers.isAddress(to)) { $("linkOut").innerHTML = `<span class="bad">Enter a valid X Layer address (or connect your wallet first).</span>`; return; }
  const name = $("creatorName").value.trim() || "Creator";
  const q = new URLSearchParams({ to, name, min: $("cMin").value, max: $("cMax").value, budget: $("cBudget").value });
  const url = location.origin + location.pathname + "#tip?" + q.toString();
  const links = JSON.parse(localStorage.getItem("tapetip_links") || "[]");
  links.unshift({ name, url, at: new Date().toISOString() });
  localStorage.setItem("tapetip_links", JSON.stringify(links.slice(0, 20)));
  $("linkOut").innerHTML = `<div>Your link:</div><div><a class="mono" href="${esc(url)}">${esc(url)}</a></div><div class="row" style="margin-top:8px"><button class="ghost" id="copyBtn">Copy link</button><button class="ghost" id="openBtn">Open link</button></div>`;
  $("copyBtn").onclick = () => navigator.clipboard.writeText(url).then(() => { $("copyBtn").textContent = "Copied ✓"; });
  $("openBtn").onclick = () => location.assign(url);
  renderLog();
}

async function connect() {
  if (!window.ethereum) { $("walletState").textContent = "No EVM wallet found in this browser — install MetaMask or OKX Wallet."; return; }
  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const addrs = await provider.send("eth_requestAccounts", []);
    account = addrs[0];
    $("walletState").innerHTML = `Connected: <span class="addr">${account}</span>`;
    if (!$("creatorAddr").value) $("creatorAddr").value = account;
  } catch (e) { $("walletState").textContent = "Connection rejected: " + e.message.slice(0, 120); }
}

$("connectBtn").onclick = connect;
$("runTruthBtn").onclick = runTruthTable;
$("evalBtn").onclick = checkCircuit;
$("tipBtn").onclick = sendTip;
$("makeLinkBtn").onclick = makeLink;
if (window.ethereum) { window.ethereum.on?.("accountsChanged", (a) => { account = a[0] || null; $("walletState").textContent = account ? `Connected: ${account}` : "Not connected."; }); }
renderLinkInfo();
renderLog();
runTruthTable();
