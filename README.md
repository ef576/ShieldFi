<p align="center">
  <img src="web/logo.png" alt="ShieldFi Logo" width="110" />
</p>

<h1 align="center">ShieldFi DAO</h1>

<p align="center">
  <strong>INSURANCE. ON CHAIN. FOR YOU.</strong><br />
  <em>Protection. Powered by Trust.</em><br />
  <a href="https://shieldfiinsurance.netlify.app">Live Prototype</a> ·
  <a href="https://github.com/ef576/ShieldFi">GitHub Repo</a> ·
  <a href="https://app.aragon.org/dao/ethereum-sepolia/0xeAB88853640c816e9FE5b7E01020167AFBb51402">Aragon DAO (Sepolia)</a> ·
  <a href="https://sepolia.etherscan.io/address/0xeAB88853640c816e9FE5b7E01020167AFBb51402">Sepolia Etherscan</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Live%20Demo-shieldfiinsurance.netlify.app-16a34a?style=flat-square" alt="Live Demo" />
  <img src="https://img.shields.io/badge/Network-Ethereum%20Sepolia-2563eb?style=flat-square" alt="Ethereum Sepolia" />
  <img src="https://img.shields.io/badge/Solidity-%5E0.8.20-0b1220?style=flat-square" alt="Solidity" />
  <img src="https://img.shields.io/badge/Solvency%20Floor-150%25-16a34a?style=flat-square" alt="150% Solvency" />
</p>

<p align="center">
  <img src="web/brand-banner.jpg" alt="ShieldFi Decentralized Insurance DAO" width="760" />
</p>

---

## Overview

**ShieldFi** is a decentralized parametric flight delay insurance protocol built on Ethereum Sepolia. Traditional travel insurance takes 3 to 6 weeks, requires itemized receipts and manual adjusters, and routinely excludes delays under 4 hours. ShieldFi treats a flight delay as a verifiable on-chain fact: once two independent flight data feeds confirm a delay of 120 minutes or more, `ShieldFiPolicy.sol` executes the payout automatically in under 30 seconds.

## Core Architecture

* **Parametric Escrow (`contracts/ShieldFiPolicy.sol`):** Holds policy premiums in smart contract escrow and enforces a **150% minimum pool solvency ratio** (`MIN_SOLVENCY_BPS = 15000`, `BPS_DENOMINATOR = 10000`). Expired policies unlock reserved underwriting exposure 6 hours after departure (`expirePolicy`).
* **Dual-API Oracle Verification:** Requires consensus from both **FlightAware** and **AviationStack** (`PAYOUT_THRESHOLD_MINUTES = 120`) before releasing payouts. If one feed confirms 120+ minutes and the other reports under 120 minutes, the contract withholds settlement to block false positives.
* **Interactive Web3 Dashboard (`web/`):** Built in zero-dependency HTML, CSS, and JavaScript. Quotes, policy lifecycles, dual-oracle settlement checks, and LP solvency rules run interactively in the browser (`localStorage`) for instant testing, while the MetaMask button (`EIP-6963` / `window.ethereum`) connects your wallet and verifies the Ethereum Sepolia network.

## Starter Demo State (`web/`)

| Metric | Starter Value | Notes |
| :--- | :--- | :--- |
| **Pool Liquidity** | `0.875 ETH` | `~$2,188` reserves at `$2,500/ETH` |
| **Active Exposure** | `0.35 ETH` | `2 active policies` (`#1 OK191` `0.10 ETH`, `#2 AF1383` `0.25 ETH`; `#3 LH1397` already `PaidOut` at `155m`) |
| **Solvency Ratio** | `250.0%` | Above the `150.0%` minimum floor (`MIN_SOLVENCY_BPS = 15000`) |
| **Underwriting Capacity** | `0.23 ETH` | Remaining coverage capacity before reaching `150.0%` solvency |
| **DAO Revenue (`8%` Fee)** | `0.0140 ETH` | Starter accumulated protocol fee (`PROTOCOL_FEE_BPS = 800`) |

## Revenue & Tokenomics Model

| Stream | Share / Mechanism | Purpose |
| :--- | :--- | :--- |
| **Protocol Fee** | `8%` (`PROTOCOL_FEE_BPS = 800` / `BPS_DENOMINATOR = 10000`) | Routed to the Aragon DAO treasury on every policy purchase |
| **LP Underwriting Pool** | `92%` of premiums | Backs active policies and generates yield for liquidity stakers |
| **Actuarial Spread** | `payout * (riskProb + 0.03)` | Keeps expected value positive across on-time flights |
| **Phase 2 L2 Yield** | Arbitrum / Optimism reserves | Idle collateral above 150% earns base DeFi / T-bill yield |

## Phase 2 MVP Tradeoffs

* **On-Chain Quote Signing:** The Phase 1 dashboard calculates actuarial premiums locally in `web/app.js`. Phase 2 moves quote authorization to EIP-712 signed quotes verified directly on-chain by `ShieldFiPolicy.sol`.
* **ERC-4626 USDC Vault Shares on L2:** Phase 1 tracks ETH liquidity balances in the contract and browser demo. Phase 2 upgrades LP accounting to ERC-4626 USDC vault shares on Arbitrum or Optimism for stablecoin payouts and sub-$1 gas fees.
* **3-of-N Oracle Tie-Breaker:** Phase 1 blocks settlement whenever FlightAware and AviationStack disagree across the 120-minute mark. Phase 2 adds AeroDataBox as a 3rd feed plus a 24-hour DAO dispute window.
* **Route Diversification Caps:** Phase 1 enforces an aggregate 150% pool solvency floor (`MIN_SOLVENCY_BPS = 15000`). Phase 2 adds per-airport concentration limits (such as 25% max exposure per origin airport) to reduce correlated storm risk.

## Repository Structure

```text
ShieldFi/
├── contracts/
│   └── ShieldFiPolicy.sol      # Parametric escrow, 150% solvency guard, 8% DAO fee
├── web/
│   ├── index.html              # Home, Coverage, Oracle Simulator, Pool & Revenue, Team
│   ├── styles.css              # Clean SaaS layout matched to ShieldFi brand palette
│   ├── app.js                  # Actuarial pricing, dual-oracle simulator, MetaMask support
│   ├── logo.png                # Official ShieldFi icon
│   └── brand-banner.jpg        # Brand hero banner
├── docs/
│   └── Medium_Article_Draft.md # Project report & Phase 2 tradeoff analysis
└── netlify.toml                # Zero-config Netlify publish = "web"
```

## Deploy to Netlify (10 Seconds)

1. Go to [app.netlify.com/drop](https://app.netlify.com/drop) and drag this repository folder onto the page (Netlify reads `netlify.toml` and publishes `web/` automatically), **or** connect `ef576/ShieldFi` in your Netlify dashboard.
2. To preview locally:
   ```bash
   python3 -m http.server 8765 --bind 127.0.0.1 -d web
   ```

## Team (VSE Prague · Group 2)

* **Ethan:** Project Lead & Protocol Architecture
* **Long:** Smart Contracts & Solidity Lead
* **Huy:** Oracle & Data Integration
* **Alisher:** Frontend & Web3 Interface
* **Volkan:** Risk Modeling & Tokenomics
