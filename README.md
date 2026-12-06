# TapeTip — tips that pass the circuit

**X Layer TapeOut Accelerate (Build X series) · Submission — 7 Dec 2026**

Payment links for creators on X Layer. Before any tip moves, it must pass a
**live TapeOut NAND circuit** on-chain. If the circuit says no, no money moves.

- **Live app:** https://tape-tip.vercel.app/
- **Builder:** Joshua Owoade (jozzy001mail), Nigeria, student
- **Demo video:** link added in the submission form (≤ 3 min walkthrough)

## The problem

Creators — streamers, writers, open-source devs, small sellers — want tips
without signing up for a custodial platform, handing over ID, or paying a
monthly fee. Existing tip jars are accounts, not links: lose the account,
lose the income. A creator should own their tip jar the way they own their
wallet address.

## What TapeTip does

1. A creator makes a payment link: their X Layer address + a min tip, max
   tip and daily budget cap. The link is just a URL — no account, no signup.
2. A tipper opens the link, connects a wallet (MetaMask / OKX Wallet),
   enters an amount and ticks a confirmation.
3. **The TapeOut gate runs first.** The app calls `eval(1, inputs)` on a
   live TapeOut processor on X Layer mainnet. Bit 0 = amount inside the
   creator's limits; bit 1 = tipper confirmed. Only if the circuit returns
   `0x01` does the tip proceed.
4. The tip settles on-chain on X Layer testnet (chain 1952) and the receipt
   shows the packed circuit inputs, the raw `eval()` output, the processor
   address and the explorer link — anyone can re-run the check.

## How TapeOut is used (verifiable)

| Item | Value |
|---|---|
| TapeOut factory (X Layer mainnet) | `0x1f09daefa827f02cbb40967cc91b259763760761` |
| Processor (Cerebr public AND processor) | `0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF` |
| Circuit | `#1` — 2-input AND (NAND netlist), `eval(1, inputs)` |
| Eval RPC | `https://xlayerrpc.okx.com` (X Layer mainnet, chain 196) |
| Truth table (verified live 6 Dec 2026) | `0x00→0x00`, `0x01→0x00`, `0x02→0x00`, `0x03→0x01` |
| Settlement chain | X Layer testnet, chain 1952, RPC `https://testrpc.xlayer.tech/terigon` |
| TipJar contract | `contracts/TipJar.sol` — compiled, deploy script in `scripts/deploy.mjs` |

We build on an **existing public TapeOut processor and circuit**, which the
hackathon FAQ explicitly allows ("You may build using existing TapeOut
processors, circuits and developer tools"). The interface and settlement run
outside the circuit, also per the FAQ; the policy decision itself is the
on-chain circuit's output.

The `TapeTipJar` contract adds on-chain link storage, per-link amount-range
checks and a daily-budget cap, and records the circuit's 1-byte verdict in
every `TipSent` event for audit. It is compiled and ready; deployment to
X Layer testnet waits only on a faucet claim of 0.2 testnet OKB for the
deployer `0x1e6eAc33146B0230D2f541E0D86E95D160B71716`
(`https://web3.okx.com/xlayer/faucet`). The front end auto-switches to the
contract as soon as its address is set in `public/app.js`
(`TIPJAR_ADDRESS`). When the contract is deployed on X Layer mainnet — the
same chain as the processor — the gate can be re-evaluated on-chain inside
`tip()`.

## Target users & how to reach them

- **Users:** streamers, newsletter writers, open-source developers and
  small creators in Nigeria and worldwide who want tips without a custodial
  account. First beachhead: Nigerian creator communities (X, WhatsApp and
  Telegram groups) where creators already share payment links.
- **Reach:** creators share their TapeTip link in bios and posts; every
  shared link is distribution. Plus demo Shorts showing a tip passing the
  circuit in under a minute.

## Revenue model

Free for creators up to 100 tips/month. After that, a 1% fee on tips
(capped, always shown before paying) for hosted link pages, plus paid "pro"
link pages with custom themes. Users pay because the link is theirs — an
address and limits, no account to lose, no monthly bill — and keep using it
because every tip is gated by a public, verifiable circuit instead of a
platform's black box.

## Run it yourself

```bash
# front end — static site, no build step
npx serve public            # or: deploy to Vercel (vercel --prod)

# contract — compile + deploy (needs 0.2 testnet OKB from the OKX faucet)
node scripts/compile.mjs
node scripts/deploy.mjs    # reads deployer-key.json (git-ignored, mode 600)
```

Verify the circuit from any terminal (no wallet needed):

```js
// node — ethers v6
import { ethers } from "ethers";
const c = new ethers.Contract(
  "0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF",
  ["function eval(uint256 circuitId, bytes calldata inputs) external view returns (bytes memory)"],
  new ethers.JsonRpcProvider("https://xlayerrpc.okx.com"));
console.log(await c.eval(1, "0x03")); // 0x01 — both bits set, AND passes
console.log(await c.eval(1, "0x01")); // 0x00 — consent bit missing, AND fails
```

## Project layout

```
public/index.html   front end (single page)
public/app.js       wallet + TapeOut eval + tip flow
contracts/TipJar.sol
scripts/compile.mjs scripts/deploy.mjs
```

## Status / honesty notes

- The live TapeOut `eval()` integration is real and was verified against
  X Layer mainnet on 6 Dec 2026 (see truth table above).
- Tips settle today as native testnet-OKB transfers on chain 1952; the
  TipJar contract deployment is pending a faucet claim (browser step).
  Nothing in the app is mocked: if the circuit rejects, the tip button
  stays disabled; if the faucet is unfunded, no contract address is shown.
- Testnet tokens only — nothing here has monetary value.
