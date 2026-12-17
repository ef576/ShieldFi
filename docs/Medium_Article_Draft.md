# ShieldFi: Building Parametric Flight Delay Insurance on Ethereum Sepolia

If you have ever tried to claim travel insurance after a delayed flight, you already know how broken the process is. Traditional insurers take three to six weeks to review claims, ask passengers for boarding passes and receipts, and often exclude delays under four hours. Worse, up to 40% of every premium dollar goes toward claims adjusters and corporate overhead instead of actual payouts.

For our Bitcoin and Blockchain final group project at VSE Prague, our five-person team built **ShieldFi**, a decentralized flight delay insurance prototype on the Ethereum Sepolia testnet. ShieldFi uses parametric insurance, which means payouts follow a simple math rule based on public flight data rather than a slow human review. Once two independent flight data feeds confirm a delay of 120 minutes or more (`PAYOUT_THRESHOLD_MINUTES = 120`), our smart contract releases the payout automatically in under 30 seconds.

Many travelers ask why anyone would buy flight delay insurance when premium credit cards include travel protection. Credit card coverage usually requires a 6 to 12 hour delay, itemized hotel and meal receipts, and a manual reimbursement claim that takes weeks to settle. ShieldFi pays cash directly to your crypto wallet at the 2-hour mark with zero receipts or paperwork.

## Project Links & Live Artifacts

You can explore our working web prototype, inspect the Solidity source code, and view our governance setup on the Ethereum Sepolia testnet. All four project links are live and verified below:

* **Live Interactive Prototype (Netlify):** https://shieldfiinsurance.netlify.app
* **Smart Contract & Source Code (GitHub):** https://github.com/ef576/ShieldFi
* **Aragon Governance DAO (Sepolia, SFIP Token):** https://app.aragon.org/dao/ethereum-sepolia/0xeAB88853640c816e9FE5b7E01020167AFBb51402
* **Sepolia Etherscan (DAO Contract):** https://sepolia.etherscan.io/address/0xeAB88853640c816e9FE5b7E01020167AFBb51402

## How ShieldFi Works Under the Hood

ShieldFi is built around three core pieces so travelers get fast payouts while liquidity providers (the community members who fund the insurance pool) stay protected from insolvency. Here is how each layer works together from policy purchase to settlement:

* **Smart Contract Escrow (`ShieldFiPolicy.sol`):** An escrow smart contract works like a locked digital vault that only releases money when strict code rules are met. Travelers pick a route, departure date, and coverage tier, and `purchasePolicy` checks that the pool keeps at least a **150% solvency ratio** (`MIN_SOLVENCY_BPS = 15000`, where basis points measure percentages out of `BPS_DENOMINATOR = 10000`). Solvency ratio simply means total pool funds divided by the maximum payouts owed on active flights, and if no qualifying delay occurs within 6 hours after departure, `expirePolicy` releases that locked exposure.
* **Dual-API Oracle Verification:** Blockchains cannot read airline websites on their own, so they rely on oracles (data bridges that bring real-world flight times onto the chain). Using a single data feed is risky because one API glitch could trigger a wrong payout, so `submitOracleReport` checks both `flightAwareOracle` (**FlightAware**) and `aviationStackOracle` (**AviationStack**). Both feeds must confirm at least 120 minutes (`PAYOUT_THRESHOLD_MINUTES = 120`) to pay out automatically, while any disagreement blocks the payout to prevent false positives.
* **Interactive Web App & MetaMask Support:** On our Netlify web app, anyone can test policy quotes, simulate dual-oracle delays, and stake liquidity right away in the browser without needing testnet ETH. The starter demo loads with `0.875 ETH` in pool liquidity (~`$2,188` reserves at `$2,500/ETH`), `0.35 ETH` in active exposure across two active policies (`#1 OK191` at `0.10 ETH` and `#2 AF1383` at `0.25 ETH`, alongside `#3 LH1397` already `PaidOut` at a `155m` delay for `0.10 ETH`), a `250.0%` solvency ratio, `0.23 ETH` in remaining underwriting capacity, `0.0140 ETH` in starter DAO revenue, and a `0.250 ETH` (`28.57%`) sample LP stake. Connecting MetaMask displays your wallet address and Sepolia network status, while the interactive web app simulates policy quotes, dual-oracle delays, and LP deposits or withdrawals locally in the browser, backed by the deployed Solidity contract and Aragon DAO on Sepolia.

## How ShieldFi Makes Money (Business Model & Unit Economics)

During our class presentation, a key question was how a decentralized insurance protocol earns steady revenue. Traditional insurers already show that flight underwriting is profitable, and replacing manual adjusters with code lets ShieldFi keep costs far lower for travelers.

* **8% Protocol Fee to the Aragon DAO:** Every time a traveler buys a policy, `PROTOCOL_FEE_BPS = 800` routes `8%` of the premium (`800 / 10000` basis points) directly to the ShieldFi Aragon DAO treasury as protocol revenue. Even with this fee, ShieldFi operates at a fraction of the 30% to 40% administrative overhead charged by legacy travel insurers.
* **Actuarial Underwriting Spread (92% to LPs):** The remaining `92%` of each premium flows into the liquidity pool to back active policies and reward liquidity providers. In the web app, quotes follow `totalPremium = payout * (riskProb + 0.03)` using historical route delay odds (`OK191 = 12%`, `LH1397 = 9%`, `AF1383 = 14%`, `KL1356 = 11%`, `BA855 = 15%`, and `CUSTOM = 12%`), so unspent premiums from on-time flights stay in the pool as yield.
* **Yield on Idle Solvency Reserves:** Because `ShieldFiPolicy.sol` enforces a 150% collateral floor, a large share of pool capital sits idle while flights are in the air. On Layer-2 networks like Arbitrum or Optimism, excess reserves can be routed into low-risk lending markets or tokenized T-bills to earn base interest on top of underwriting fees.
* **Partner Commissions & Embedded Checkout (Future Scale):** Long term, ShieldFi can either partner with existing travel insurance providers for commissions or expand its own decentralized underwriting pool. Integrating the quote widget directly into airline or booking checkouts lets travelers add two-hour delay protection in one click.

Holders of our **SFIP** governance token on Sepolia can vote through our Aragon DAO to adjust the protocol fee rate, approve new flight routes, and manage how treasury revenue is allocated. Keeping these parameters governed on chain lets underwriters and community members verify every rule change publicly.

## Team Structure & Responsibilities

Our five-member team split the protocol into clear engineering, oracle, frontend, and risk workstreams. Each member owned a core piece of the smart contract, data pipeline, or user experience:

* **Ethan (Project Lead & Protocol Architecture):** Led project milestones, defined the parametric trigger logic, and deployed the ShieldFi Aragon DAO governance architecture on Sepolia.
* **Long (Smart Contracts & Solidity Lead):** Built the `ShieldFiPolicy.sol` escrow, 150% solvency guard, 92%/8% fee split, and automated payout logic.
* **Huy (Oracle & Data Integration):** Designed the dual-API flight status pipeline connecting FlightAware and AviationStack feeds.
* **Alisher (Frontend & Web3 Interface):** Built the Netlify web dashboard, MetaMask wallet integration, and real-time claim simulator.
* **Volkan (Risk Modeling & Tokenomics):** Modeled actuarial route pricing, the 92%/8% premium split, and liquidity pool staking incentives.

## Evaluation Benchmarks & Known MVP Tradeoffs

We evaluated our MVP against five concrete targets: sub-30-second payout settlement, 100% dual-oracle trigger accuracy, under `$1.00` transaction costs when deployed to Layer-2 rollups (Arbitrum and Optimism), a strict 150% minimum pool solvency ratio, and a working public prototype backed by an active Sepolia DAO. Keeping the semester scope tight let us ship every core safeguard cleanly without overcomplicating the contract.

To keep our Phase 1 MVP focused and auditable, we documented four deliberate architectural tradeoffs. Each item below maps directly to our Phase 2 production roadmap:

* **On-Chain Quote Signing:** Moving from frontend quote calculation to EIP-712 signed quotes so `purchasePolicy` verifies actuarial pricing cryptographically on chain.
* **ERC-4626 USDC Vault Shares on L2:** Upgrading from raw ETH `lpBalances` to yield-bearing USDC vault shares on Arbitrum or Optimism so liquidity providers earn and withdraw yield cleanly without ETH price volatility.
* **3-of-N Oracle Tie-Breaker:** Adding a third flight data feed (such as AeroDataBox via Chainlink Functions) and a 24-hour DAO dispute window so a 2-of-3 majority resolves mismatches instead of stalling payouts.
* **Route Diversification Caps:** Capping total active exposure per origin airport (for example, max 25% of pool capacity in Prague) to eliminate correlated single-storm tail risk.

Building ShieldFi showed us how well parametric logic fits on-chain smart contracts. When an insurance claim is reduced to verifiable flight timestamps rather than subjective paperwork, both travelers and underwriters win.
