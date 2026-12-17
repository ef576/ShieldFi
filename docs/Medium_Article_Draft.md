# ShieldFi: Building Parametric Flight Delay Insurance on Ethereum Sepolia

If you have ever tried to claim travel insurance after a delayed flight, you already know how broken the process is. Traditional insurers take three to six weeks to review claims, force passengers to mail in boarding passes and receipts, and routinely exclude delays under four hours. Worse, up to 40% of every premium dollar goes toward claims adjusters and corporate overhead rather than actual payouts.

For our Bitcoin and Blockchain final group project at VSE Prague, our five-person team built **ShieldFi**, a decentralized parametric flight delay insurance prototype on the Ethereum Sepolia testnet. Instead of waiting weeks for human approval, a flight delay is treated as a simple binary fact: once two independent flight data feeds confirm a delay of 120 minutes or more, our smart contract releases the payout automatically in under 30 seconds.

Why pay for parametric coverage when premium credit cards include travel protection? Credit card coverage typically requires a 6 to 12 hour delay, itemized hotel and meal receipts, and a manual reimbursement claim that takes weeks. ShieldFi pays instant cash directly to your wallet at the 2-hour mark with zero receipts.

You can test the live interactive prototype, inspect our smart contract, and view our on-chain governance DAO using the links below:

* **Live Interactive Prototype (Netlify):** https://shieldfiinsurance.netlify.app
* **Smart Contract & Source Code (GitHub):** https://github.com/ef576/ShieldFi
* **Aragon Governance DAO (Sepolia, SFIP Token):** https://app.aragon.org/dao/ethereum-sepolia/0xeAB88853640c816e9FE5b7E01020167AFBb51402
* **Sepolia Etherscan (DAO Contract):** https://sepolia.etherscan.io/address/0xeAB88853640c816e9FE5b7E01020167AFBb51402

## How ShieldFi Works Under the Hood

We designed ShieldFi around three core building blocks so that travelers get instant payouts without exposing liquidity providers to insolvency risk:

* **Smart Contract Escrow (`ShieldFiPolicy.sol`):** Travelers pick a route, departure date, and coverage tier, then pay their premium into our Solidity contract. Before minting any policy, the contract checks that the underwriting pool will still hold at least a **150% capital solvency ratio** relative to total active exposure.
* **Dual-API Oracle Verification:** Relying on a single data source creates a single point of failure. Our oracle pipeline checks both **FlightAware** and **AviationStack** before triggering a payout. If both feeds confirm a delay of at least 120 minutes, the contract pays the traveler immediately; if the feeds disagree, the payout is blocked to prevent false positives.
* **No-Wallet Demo Mode + MetaMask Support:** On our Netlify web app, anyone can test policy quotes, simulate dual-oracle delays, and stake liquidity right away in Demo Mode without needing testnet ETH, or connect MetaMask on Sepolia to interact directly.

## How ShieldFi Makes Money (Business Model & Unit Economics)

One of the biggest questions we got during our class presentation was how a decentralized insurance protocol actually generates revenue. Traditional insurers already prove that the underlying math is profitable, and removing manual adjusters lets ShieldFi capture margin at a much lower cost to travelers.

Our economic model splits revenue between the protocol treasury and the community underwriters:

1. **8% Protocol Fee to the Aragon DAO:** Every time a traveler buys a policy, 8% of the premium is routed directly to the ShieldFi Aragon DAO treasury as protocol revenue. Even with this fee, ShieldFi operates at a fraction of the 30% to 40% administrative overhead charged by legacy travel insurers.
2. **Actuarial Underwriting Spread (92% to LPs):** The remaining 92% of each premium flows into the liquidity pool. Policies are priced using historical route delay probabilities plus a small risk margin (for example, a route with a 12% chance of a two-hour delay is priced at 15% of the payout amount). Because most flights land on time, unspent premiums stay in the pool as real yield for liquidity providers.
3. **Yield on Idle Solvency Reserves:** Because `ShieldFiPolicy.sol` enforces a 150% collateral floor, a large portion of pool capital sits idle while flights are in the air. On Layer-2 networks like Arbitrum or Optimism, excess reserves can be routed into low-risk lending markets or tokenized T-bills to earn base interest on top of underwriting fees.
4. **Partner Commissions & Embedded Checkout (Future Scale):** Long term, ShieldFi can either partner with existing travel insurance providers for commissions or expand its own decentralized underwriting pool, integrating its quote widget directly into booking platforms.

Holders of our **SFIP** governance token on Sepolia can vote through our Aragon DAO to adjust the protocol fee rate, approve new flight routes, and manage how treasury revenue is allocated.

## Team Structure & Responsibilities

Our five-member team divided the protocol into clear engineering and economic workstreams:

* **Ethan (Project Lead & Protocol Architecture):** Led project milestones, defined the parametric trigger logic, and designed the ShieldFi DAO governance architecture on Sepolia.
* **Long (Smart Contracts & Solidity Lead):** Built the `ShieldFiPolicy.sol` escrow, solvency guard, and automated payout logic.
* **Huy (Oracle & Data Integration):** Designed the dual-API flight status pipeline connecting FlightAware and AviationStack feeds.
* **Alisher (Frontend & Web3 Interface):** Built the Netlify web dashboard, MetaMask wallet integration, and real-time claim simulator.
* **Volkan (Risk Modeling & Tokenomics):** Modeled actuarial route pricing, the 92%/8% premium split, and liquidity pool staking incentives.

## Evaluation Benchmarks & Known MVP Tradeoffs

We measured our MVP against five concrete targets: sub-30-second payout settlement, 100% dual-oracle trigger accuracy, under $1.00 transaction costs when deployed to Layer-2 rollups (Arbitrum and Optimism), a strict 150% minimum pool solvency ratio, and a working public prototype.

To keep the semester MVP focused, we documented four known tradeoffs that our Phase 2 production roadmap directly addresses:

* **On-Chain Quote Signing:** Moving from frontend quote calculation to EIP-712 signed quotes so `purchasePolicy` verifies actuarial pricing on chain.
* **ERC-4626 USDC Vault Shares on L2:** Upgrading from raw ETH `lpBalances` to yield-bearing USDC vault shares on Arbitrum or Optimism so liquidity providers earn and withdraw yield cleanly without ETH price volatility.
* **3-of-N Oracle Tie-Breaker:** Adding a third flight data feed (such as AeroDataBox via Chainlink Functions) and a 24-hour DAO dispute window so a 2-of-3 majority resolves mismatches instead of stalling payouts.
* **Route Diversification Caps:** Capping total active exposure per origin airport (for example, max 25% of pool capacity in Prague) to eliminate correlated single-storm tail risk.

Building ShieldFi showed us how well parametric logic fits on-chain smart contracts. When an insurance claim is reduced to verifiable flight timestamps rather than subjective paperwork, both travelers and underwriters win.
