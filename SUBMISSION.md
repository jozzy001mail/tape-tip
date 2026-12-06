# TapeTip — submission pack for X Layer TapeOut Accelerate

Official submission form (link taken from the official OKX event page HTML,
https://web3.okx.com/xlayer/build-x-series):

**https://forms.gle/EoDNbxQ65dev1wFd9**

Deadline: **Mon 7 Dec 2026, 23:59 UTC** (Tue 8 Dec 00:59 WAT). Provisional
per the event page; the page still shows this date as of 6 Dec 2026 08:15 UTC.

## What is already done (verified 6 Dec 2026)

- Live app: https://tape-tip.vercel.app/ (public, loads, title + app.js verified)
- Public repo: https://github.com/jozzy001mail/tape-tip (commit 50e863d, branch main)
- TapeOut integration VERIFIED LIVE: `eval(1, inputs)` on Cerebr processor
  `0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF`, circuit #1, X Layer mainnet
  (chain 196): `0x00→0x00`, `0x01→0x00`, `0x02→0x00`, `0x03→0x01`
- TipJar contract compiles (Solidity 0.8.26, 2,233 bytes bytecode, 12 ABI entries)
- Deployer wallet: `0x1e6eAc33146B0230D2f541E0D86E95D160B71716` (testnet balance 0)

## Suggested form answers (copy/paste)

- **Project name:** TapeTip — tips that pass the circuit
- **Project description:** Payment links for creators on X Layer. A creator
  makes a link (address + min/max tip + daily cap); before any tip moves it
  must pass a live TapeOut NAND circuit on-chain — amount inside limits AND
  tipper confirmation — evaluated with eval(1, inputs) on Cerebr's public
  AND processor (circuit #1) on X Layer mainnet. Settlement on X Layer
  testnet (chain 1952). Target users: streamers, writers, open-source devs
  and small creators who want tips without a custodial account. Revenue:
  free up to 100 tips/month, then 1% on tips + paid pro link pages.
  Built 6 Dec 2026 for this hackathon; all code in the repo is new.
- **Live app / access link:** https://tape-tip.vercel.app/
- **GitHub repo:** https://github.com/jozzy001mail/tape-tip
- **TapeOut processor contract:** `0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF` (X Layer mainnet, chain 196)
- **Circuit ID:** 1 (2-input AND, NAND netlist)
- **TapeOut factory:** `0x1f09daefa827f02cbb40967cc91b259763760761`
- **Settlement chain:** X Layer testnet, chain 1952
- **TipJar contract:** `contracts/TipJar.sol` in the repo (deployment pending
  faucet — see below; address to be added when deployed)
- **Team:** Joshua Owoade (solo), jozzy001mail@gmail.com, Nigeria, 22
- **Demo video:** (add link if recorded — recommended, ≤ 3 min)

## Remaining steps (need a browser tap — in order)

### 1. SUBMIT the form (required, before 7 Dec 23:59 UTC)
Open https://forms.gle/EoDNbxQ65dev1wFd9 in the browser, fill in the answers
above. A Google sign-in may be required — that is Owoade's tap; no
submission ID is returned by the form, so screenshot the confirmation page.

### 2. Fund the deployer + deploy TipJar (strongly recommended, ~10 min)
a. Open https://web3.okx.com/xlayer/faucet in the browser, paste
   `0x1e6eAc33146B0230D2f541E0D86E95D160B71716`, claim 0.2 testnet OKB.
   (Free testnet tokens; may ask for a captcha — that is the tap.)
b. Then run in `~/workspace/xlayer-tapeout`: `node scripts/deploy.mjs`
   (uses `deployer-key.json`, mode 600, git-ignored).
c. Put the deployed address into `public/app.js` (`TIPJAR_ADDRESS`),
   redeploy: `cd public && ~/.npm-global/bin/vercel --prod --yes`,
   commit + push, and update the form entry / README with the address.
   Explorer: https://www.oklink.com/xlayer-test/address/<address>

### 3. Demo video (recommended, ≤ 3 min)
Record a phone/browser screen walkthrough of https://tape-tip.vercel.app/:
open the live truth table (4 eval calls), create a link, run the circuit
check on a tip, show the verdict. Upload unlisted to YouTube and add the
link to the form entry (or reply in the event Telegram).

## Contacts
Builder: Joshua Owoade — jozzy001mail@gmail.com — GitHub jozzy001mail
Event page: https://web3.okx.com/xlayer/build-x-series
