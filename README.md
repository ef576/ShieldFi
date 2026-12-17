<p align="center">
  <img src="web/logo.png" alt="ShieldFi Logo" width="110" />
</p>

<h1 align="center">ShieldFi DAO</h1>

<p align="center">
  <strong>INSURANCE. ON CHAIN. FOR YOU.</strong><br />
  <em>Protection. Powered by Trust.</em><br />
  <a href="https://shieldfiinsurance.netlify.app">Live Prototype</a> ·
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

* **Parametric Escrow (`contracts/ShieldFiPolicy.sol`):** Holds policy premiums in smart contract escrow, enforces a strict **150% minimum pool solvency ratio** (`MIN_SOLVENCY_BPS = 15000`), and releases payouts automatically upon dual-oracle consensus.
* **Dual-API Oracle Verification:** Requires agreement from both **FlightAware** and **AviationStack** (`>= 120` minutes) before releasing funds, blocking mismatched feeds to prevent false positives.
* **Interactive Web3 Dashboard (`web/`):** Built in zero-dependency HTML, CSS, and JavaScript with instant browser preview mode plus MetaMask (`EIP-6963` / `window.ethereum`) Sepolia support.

## Revenue & Tokenomics Model

| Stream | Share / Mechanism | Purpose |
| :--- | :--- | :--- |
| **Protocol Fee** | `8%` (`PROTOCOL_FEE_BPS = 800`) | Routed to the ShieldFi DAO treasury on every policy purchase |
| **LP Underwriting Pool** | `92%` of premiums | Backs active policies and generates yield for liquidity stakers |
| **Actuarial Spread** | Route risk + 3% margin | Keeps expected value positive across on-time flights |
| **Phase 2 L2 Yield** | Arbitrum / Optimism reserves | Idle collateral above 150% earns base DeFi / T-bill yield |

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
│   └── Medium_Article_Draft.md # Project report & investor tradeoff analysis
└── netlify.toml                # Zero-config Netlify publish = "web"
```

## Deploy to Netlify (10 Seconds)

1. Go to [app.netlify.com/drop](https://app.netlify.com/drop) and drag this repository folder onto the page (Netlify reads `netlify.toml` and publishes `web/` automatically), **or** connect `ef576/ShieldFi` in your Netlify dashboard.
2. To preview locally:
   ```bash
   python3 -m http.server 8765 --bind 127.0.0.1 -d web
   ```

## Team (VSE Prague · Group 2)

* **Ethan** — Project Lead & Protocol Architecture
* **Long** — Smart Contracts & Solidity Lead
* **Huy** — Oracle & Data Integration
* **Alisher** — Frontend & Web3 Interface
* **Volkan** — Risk Modeling & Tokenomics
