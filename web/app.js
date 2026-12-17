(() => {
  const ETH_USD = 2500;
  const DAO_FEE_RATE = 0.08; // 8% protocol fee to Aragon DAO
  const STORAGE_KEY = "shieldfi_demo_state_v2";
  const SEPOLIA_CHAIN_ID = "0xaa36a7";

  const ROUTE_RISK = {
    OK191: { label: "OK191 (PRG -> LHR)", prob: 0.12 },
    LH1397: { label: "LH1397 (PRG -> FRA)", prob: 0.09 },
    AF1383: { label: "AF1383 (PRG -> CDG)", prob: 0.14 },
    KL1356: { label: "KL1356 (PRG -> AMS)", prob: 0.11 },
    BA855: { label: "BA855 (PRG -> LHR)", prob: 0.15 },
    CUSTOM: { label: "Custom Route", prob: 0.12 }
  };

  const TAB_HEADERS = {
    coverage: {
      title: "Flight Delay Coverage",
      subtitle: "120+ minute delay protection backed by a 150% solvency pool and dual-API consensus."
    },
    oracle: {
      title: "Dual-Oracle Simulator",
      subtitle: "Test automated FlightAware and AviationStack verification and instant smart contract settlement."
    },
    pool: {
      title: "Liquidity Pool & Revenue",
      subtitle: "Underwrite flight risk, monitor the 150% solvency floor, and inspect the 92% LP / 8% DAO split."
    }
  };

  function defaultState() {
    return {
      poolLiquidity: 0.875,
      daoFeesCollected: 0.014,
      userLpBalance: 0.25,
      nextPolicyId: 4,
      policies: [
        {
          id: 1,
          flight: "OK191",
          date: "2026-12-20",
          premium: 0.015,
          payout: 0.10,
          status: "Active",
          txHash: "0x8a3f...41c9"
        },
        {
          id: 2,
          flight: "AF1383",
          date: "2026-12-22",
          premium: 0.0425,
          payout: 0.25,
          status: "Active",
          txHash: "0x3c91...9e02"
        },
        {
          id: 3,
          flight: "LH1397",
          date: "2026-12-14",
          premium: 0.012,
          payout: 0.10,
          status: "PaidOut",
          delayMinutes: 155,
          txHash: "0x7b20...d51a"
        }
      ]
    };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...base, walletAddress: null, isSepolia: false };
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        walletAddress: null,
        isSepolia: false
      };
    } catch {
      return { ...base, walletAddress: null, isSepolia: false };
    }
  }

  let state = loadState();
  let isSimulating = false;

  const $ = (id) => document.getElementById(id);

  // Integer-safe rounding & basis-point solvency checks (matches ShieldFiPolicy.sol)
  const roundEth = (val, decimals = 6) => Math.round(val * 10 ** decimals) / 10 ** decimals;
  const toMicro = (eth) => Math.round(eth * 1e6);
  const meetsSolvency = (liq, exp) => exp <= 0 || toMicro(liq) * 10000 >= toMicro(exp) * 15000;

  function formatLocalDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function saveState() {
    try {
      const persist = {
        poolLiquidity: state.poolLiquidity,
        daoFeesCollected: state.daoFeesCollected,
        userLpBalance: state.userLpBalance,
        nextPolicyId: state.nextPolicyId,
        policies: state.policies
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persist));
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  function activeExposure() {
    return roundEth(
      state.policies
        .filter((p) => p.status === "Active")
        .reduce((sum, p) => sum + p.payout, 0)
    );
  }

  function solvencyRatio(liquidity = state.poolLiquidity, exposure = activeExposure()) {
    if (exposure <= 0) return Infinity;
    return liquidity / exposure;
  }

  function randomHash() {
    const chars = "0123456789abcdef";
    let h = "0x";
    for (let i = 0; i < 64; i++) {
      h += chars[Math.floor(Math.random() * chars.length)];
    }
    return h;
  }

  function updateMetrics() {
    const exposure = activeExposure();
    const activeCount = state.policies.filter((p) => p.status === "Active").length;
    const ratio = solvencyRatio();

    $("metricLiquidity").textContent = `${state.poolLiquidity.toFixed(3)} ETH`;
    $("metricLiquidityUsd").textContent = `~$${Math.round(state.poolLiquidity * ETH_USD).toLocaleString()} reserves`;
    $("metricExposure").textContent = `${exposure.toFixed(2)} ETH`;
    $("metricPoliciesCount").textContent = `${activeCount} active ${activeCount === 1 ? "policy" : "policies"}`;
    $("metricDaoFees").textContent = `${state.daoFeesCollected.toFixed(4)} ETH`;

    const solvencyEl = $("metricSolvency");
    if (ratio === Infinity) {
      solvencyEl.textContent = "∞ (No Exposure)";
      solvencyEl.className = "metric-value solvency-ok";
    } else {
      const pct = (ratio * 100).toFixed(1);
      solvencyEl.textContent = `${pct}%`;
      solvencyEl.className = `metric-value ${meetsSolvency(state.poolLiquidity, exposure) ? "solvency-ok" : "solvency-warn"}`;
    }

    $("userLpBalance").textContent = `${state.userLpBalance.toFixed(3)} ETH`;
    const share = state.poolLiquidity > 0 ? Math.min(100, (state.userLpBalance / state.poolLiquidity) * 100) : 0;
    $("userLpShare").textContent = `${share.toFixed(2)}%`;

    const requiredReserve = roundEth(exposure * 1.5);
    const maxWithdrawable = Math.max(
      0,
      roundEth(Math.min(state.userLpBalance, state.poolLiquidity - requiredReserve))
    );
    const remainingCapacity = Math.max(0, roundEth(state.poolLiquidity / 1.5 - exposure));
    $("maxWithdrawableEth").textContent = `${maxWithdrawable.toFixed(3)} ETH`;
    $("remainingCapacityEth").textContent = `${remainingCapacity.toFixed(2)} ETH`;
  }

  function updateQuote() {
    const routeKey = $("flightSelect").value;
    const payout = parseFloat($("coverageTier").value);
    const riskProb = (ROUTE_RISK[routeKey] || ROUTE_RISK.CUSTOM).prob;

    const expectedCost = roundEth(payout * riskProb);
    const totalPremium = roundEth(payout * (riskProb + 0.03));
    const daoFee = roundEth(totalPremium * DAO_FEE_RATE);
    const lpShare = roundEth(totalPremium - daoFee);

    const postLiquidity = roundEth(state.poolLiquidity + lpShare);
    const postExposure = roundEth(activeExposure() + payout);
    const postRatio = postLiquidity / postExposure;
    const passes = meetsSolvency(postLiquidity, postExposure);

    $("qDelayProb").textContent = `${(riskProb * 100).toFixed(1)}%`;
    $("qExpectedCost").textContent = `${expectedCost.toFixed(4)} ETH`;
    $("qDaoFee").textContent = `${daoFee.toFixed(4)} ETH`;
    $("qLpShare").textContent = `${lpShare.toFixed(4)} ETH`;
    $("qTotalPremium").textContent = `${totalPremium.toFixed(4)} ETH (~$${(totalPremium * ETH_USD).toFixed(2)})`;

    const banner = $("qSolvencyCheck");
    if (passes) {
      banner.className = "solvency-banner hidden";
      $("buyPolicyBtn").disabled = false;
    } else {
      banner.className = "solvency-banner fail";
      banner.textContent = `Insufficient pool reserves: post-purchase solvency (${(postRatio * 100).toFixed(1)}%) is below 150%.`;
      $("buyPolicyBtn").disabled = true;
    }

    return { totalPremium, daoFee, lpShare, payout, passes };
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
      b.setAttribute("aria-selected", b.dataset.tab === tabName ? "true" : "false");
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${tabName}`);
    });

    const showOverview = tabName === "coverage" || tabName === "oracle" || tabName === "pool";
    $("protocolOverview").classList.toggle("hidden", !showOverview);
    if (showOverview && TAB_HEADERS[tabName]) {
      $("overviewTitle").textContent = TAB_HEADERS[tabName].title;
      $("overviewSubtitle").textContent = TAB_HEADERS[tabName].subtitle;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderPolicies() {
    const list = $("policiesList");
    const simSelect = $("simPolicySelect");
    list.innerHTML = "";
    simSelect.innerHTML = "";

    $("policyCountBadge").textContent = `${state.policies.length} Policies`;

    state.policies.forEach((p) => {
      const statusClass = p.status === "Active" ? "active" : p.status === "PaidOut" ? "paid" : "expired";
      const statusText = p.status === "PaidOut" ? `Paid Out (${p.delayMinutes || 120}m delay)` : p.status;

      const item = document.createElement("div");
      item.className = "policy-item";
      item.innerHTML = `
        <div class="policy-top">
          <span class="policy-flight">#${p.id} · ${p.flight}</span>
          <span class="pill-status ${statusClass}">${statusText}</span>
        </div>
        <div class="policy-meta">
          <span>${p.date} · Paid ${p.premium.toFixed(4)} ETH · Payout ${p.payout.toFixed(2)} ETH</span>
          ${p.status === "Active" ? `
            <div class="policy-actions-inline">
              <button type="button" class="btn-inline" data-expire-id="${p.id}">Expire</button>
              <button type="button" class="btn-inline" data-sim-id="${p.id}">Simulate Delay →</button>
            </div>
          ` : ""}
        </div>
      `;
      list.appendChild(item);

      if (p.status === "Active") {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = `Policy #${p.id} · ${p.flight} (${p.date}) · Coverage: ${p.payout.toFixed(2)} ETH`;
        simSelect.appendChild(opt);
      }
    });

    list.querySelectorAll("[data-sim-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (isSimulating) return;
        $("simPolicySelect").value = btn.dataset.simId;
        switchTab("oracle");
      });
    });

    list.querySelectorAll("[data-expire-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (isSimulating) return;
        const id = parseInt(btn.dataset.expireId, 10);
        const pol = state.policies.find((x) => x.id === id && x.status === "Active");
        if (!pol) return;
        pol.status = "Expired";
        saveState();
        updateMetrics();
        updateQuote();
        renderPolicies();
      });
    });

    if (simSelect.options.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "No active policies (buy one in Coverage first)";
      simSelect.appendChild(opt);
      $("runOracleBtn").disabled = true;
    } else {
      $("runOracleBtn").disabled = false;
    }
  }

  // Navigation listeners (top bar + home page CTA buttons/cards)
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      switchTab(el.dataset.nav);
    });
  });

  // Flight selection & quote updates
  $("flightSelect").addEventListener("change", (e) => {
    $("customFlightGroup").classList.toggle("hidden", e.target.value !== "CUSTOM");
    $("customFlightError").classList.add("hidden");
    updateQuote();
  });
  $("coverageTier").addEventListener("change", updateQuote);

  // Purchase Policy
  $("quoteForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const quote = updateQuote();
    if (!quote.passes) return;

    const route = $("flightSelect").value;
    let flight = route;
    if (route === "CUSTOM") {
      const customVal = $("customFlightInput").value.trim().toUpperCase();
      if (!/^[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/.test(customVal)) {
        $("customFlightError").classList.remove("hidden");
        $("customFlightInput").focus();
        return;
      }
      $("customFlightError").classList.add("hidden");
      flight = customVal;
    }

    const todayStr = formatLocalDate();
    const date = $("departureDate").value;
    if (!date || date < todayStr) {
      $("departureDateError").classList.remove("hidden");
      $("departureDate").focus();
      return;
    }
    $("departureDateError").classList.add("hidden");

    state.poolLiquidity = roundEth(state.poolLiquidity + quote.lpShare);
    state.daoFeesCollected = roundEth(state.daoFeesCollected + quote.daoFee);

    state.policies.unshift({
      id: state.nextPolicyId++,
      flight,
      date,
      premium: quote.totalPremium,
      payout: quote.payout,
      status: "Active",
      txHash: randomHash()
    });

    saveState();
    updateMetrics();
    updateQuote();
    renderPolicies();

    const btn = $("buyPolicyBtn");
    const orig = btn.textContent;
    btn.textContent = `Policy #${state.nextPolicyId - 1} Minted!`;
    setTimeout(() => {
      btn.textContent = orig;
    }, 1800);
  });

  // Dual-Oracle Simulator
  const delaySlider = $("delaySlider");
  delaySlider.addEventListener("input", () => {
    $("delayValueLabel").textContent = `${delaySlider.value} minutes`;
  });

  document.querySelectorAll(".btn-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      delaySlider.value = chip.dataset.delay;
      $("delayValueLabel").textContent = `${chip.dataset.delay} minutes`;
    });
  });

  function setStep(stepId, statusClass, statusText, descText) {
    const el = $(stepId);
    el.className = `pipe-step ${statusClass}`;
    el.querySelector(".pipe-status").textContent = statusText;
    if (descText) {
      el.querySelector(".pipe-desc").textContent = descText;
    }
  }

  function resetOraclePipeline() {
    setStep("stepFlightAware", "", "Idle", "Waiting for simulation");
    setStep("stepAviationStack", "", "Idle", "Waiting for simulation");
    setStep("stepConsensus", "", "Idle", "Requires both feeds >= 120 minutes");
    setStep("stepPayout", "", "Idle", "Automatic wallet transfer on Sepolia");
    $("settlementTimer").textContent = "Target: < 30s";
    $("txLogBox").classList.add("hidden");
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  $("runOracleBtn").addEventListener("click", async () => {
    if (isSimulating) return;
    const policyId = parseInt($("simPolicySelect").value, 10);
    const policy = state.policies.find((p) => p.id === policyId && p.status === "Active");
    if (!policy) return;

    isSimulating = true;
    const btn = $("runOracleBtn");
    btn.disabled = true;
    $("simPolicySelect").disabled = true;
    const txBox = $("txLogBox");
    txBox.classList.add("hidden");

    const faDelay = parseInt(delaySlider.value, 10);
    const mismatch = $("simulateMismatch").checked;
    const asDelay = mismatch ? 40 : faDelay;
    const startTime = performance.now();

    try {
      setStep("stepFlightAware", "running", "Querying...", `Fetching ${policy.flight} status from FlightAware`);
      setStep("stepAviationStack", "", "Pending", "Waiting for FlightAware...");
      setStep("stepConsensus", "", "Pending", "Requires both feeds >= 120 minutes");
      setStep("stepPayout", "", "Pending", "Automatic wallet transfer on Sepolia");

      await wait(600);
      const faOk = faDelay >= 120;
      setStep(
        "stepFlightAware",
        faOk ? "pass" : "fail",
        `${faDelay}m`,
        `FlightAware attested ${faDelay}m delay (${faOk ? "Qualifies" : "Below 120m"})`
      );

      setStep("stepAviationStack", "running", "Querying...", `Fetching ${policy.flight} status from AviationStack`);
      await wait(600);
      const asOk = asDelay >= 120;
      setStep(
        "stepAviationStack",
        asOk ? "pass" : "fail",
        `${asDelay}m`,
        `AviationStack attested ${asDelay}m delay (${asOk ? "Qualifies" : "Below 120m"})`
      );

      setStep("stepConsensus", "running", "Checking...", "Verifying dual-oracle agreement");
      await wait(500);

      if (faOk && asOk && policy.status === "Active" && state.poolLiquidity >= policy.payout) {
        setStep("stepConsensus", "pass", "Matched", "Both APIs confirm >= 120m delay (100% accuracy)");
        setStep("stepPayout", "running", "Sending...", `Releasing ${policy.payout.toFixed(2)} ETH from pool`);
        await wait(650);

        policy.status = "PaidOut";
        policy.delayMinutes = faDelay;
        state.poolLiquidity = roundEth(state.poolLiquidity - policy.payout);
        const elapsedSec = ((performance.now() - startTime) / 1000).toFixed(2);
        const txHash = randomHash();

        setStep("stepPayout", "pass", `${elapsedSec}s`, `Paid ${policy.payout.toFixed(2)} ETH to policyholder`);
        $("settlementTimer").textContent = `Settled in ${elapsedSec}s`;

        txBox.className = "tx-log";
        txBox.textContent = `PayoutExecuted(policyId=${policy.id}, flight=${policy.flight}, amount=${policy.payout.toFixed(2)} ETH) | Sepolia Tx: ${txHash}`;
        txBox.classList.remove("hidden");

        saveState();
        updateMetrics();
        updateQuote();
        renderPolicies();
      } else {
        const hasMismatch = faOk !== asOk;
        setStep(
          "stepConsensus",
          "fail",
          "Blocked",
          hasMismatch
            ? "Oracle mismatch detected: payout blocked to prevent false positive"
            : "Delay under 120m threshold: no payout triggered"
        );
        setStep("stepPayout", "fail", "Skipped", "Funds remain safely locked in liquidity pool");

        txBox.className = "tx-log warn";
        txBox.textContent = hasMismatch
          ? `Dual-Oracle Guard Triggered: FlightAware (${faDelay}m) vs AviationStack (${asDelay}m). Zero false-positive payouts.`
          : `No Payout: Reported delay (${faDelay}m FlightAware, ${asDelay}m AviationStack) is below the 120-minute parametric threshold.`;
        txBox.classList.remove("hidden");
      }
    } finally {
      isSimulating = false;
      $("simPolicySelect").disabled = false;
      btn.disabled = $("simPolicySelect").options.length === 0 || !$("simPolicySelect").value;
    }
  });

  // Liquidity Pool Staking & Withdrawals
  $("stakeLpBtn").addEventListener("click", () => {
    const amt = parseFloat($("lpAmountInput").value);
    if (isNaN(amt) || amt <= 0) {
      $("lpFeedback").textContent = "Enter a positive ETH amount greater than 0 to stake.";
      $("lpAmountInput").focus();
      return;
    }
    state.poolLiquidity = roundEth(state.poolLiquidity + amt);
    state.userLpBalance = roundEth(state.userLpBalance + amt);
    $("lpFeedback").textContent = `Staked ${amt.toFixed(3)} ETH into the underwriting pool.`;
    saveState();
    updateMetrics();
    updateQuote();
  });

  $("withdrawLpBtn").addEventListener("click", () => {
    const amt = parseFloat($("lpAmountInput").value);
    if (isNaN(amt) || amt <= 0) {
      $("lpFeedback").textContent = "Enter a positive ETH amount greater than 0 to withdraw.";
      $("lpAmountInput").focus();
      return;
    }

    const maxAllowed = Math.min(state.userLpBalance, state.poolLiquidity);
    if (amt > maxAllowed) {
      $("lpFeedback").textContent = `Cannot withdraw more than available LP balance (${maxAllowed.toFixed(3)} ETH).`;
      return;
    }

    const remainingLiquidity = roundEth(state.poolLiquidity - amt);
    const exposure = activeExposure();
    if (!meetsSolvency(remainingLiquidity, exposure)) {
      $("lpFeedback").textContent = "Blocked by ShieldFiPolicy.sol: withdrawal would breach the 150% solvency floor.";
      return;
    }

    state.poolLiquidity = remainingLiquidity;
    state.userLpBalance = roundEth(state.userLpBalance - amt);
    $("lpFeedback").textContent = `Withdrew ${amt.toFixed(3)} ETH from the pool.`;
    saveState();
    updateMetrics();
    updateQuote();
  });

  // Reset Demo button
  $("resetDemoBtn").addEventListener("click", () => {
    if (isSimulating) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    const walletAddress = state.walletAddress;
    const isSepolia = state.isSepolia;
    state = { ...defaultState(), walletAddress, isSepolia };
    resetOraclePipeline();
    updateMetrics();
    updateQuote();
    renderPolicies();
  });

  // EIP-6963 + window.ethereum provider detection
  let detectedProviders = [];
  const boundProviders = new WeakSet();
  window.addEventListener("eip6963:announceProvider", (event) => {
    detectedProviders.push(event.detail);
  });
  window.dispatchEvent(new Event("eip6963:requestProvider"));

  function updateWalletButton() {
    if (!state.walletAddress) {
      $("connectWalletBtn").textContent = "Connect MetaMask";
      return;
    }
    const shortAddr = `${state.walletAddress.slice(0, 6)}...${state.walletAddress.slice(-4)}`;
    $("connectWalletBtn").textContent = state.isSepolia ? `${shortAddr} · Sepolia` : shortAddr;
  }

  $("connectWalletBtn").addEventListener("click", async () => {
    const provider =
      detectedProviders.find((p) => p.info?.rdns === "io.metamask")?.provider ||
      detectedProviders[0]?.provider ||
      window.ethereum;

    if (!provider) {
      alert("MetaMask (or an EVM browser wallet) was not detected. You can continue testing in preview mode.");
      return;
    }
    try {
      const accounts = await provider.request({ method: "eth_requestAccounts" });
      state.walletAddress = accounts[0] || null;

      let chainId = await provider.request({ method: "eth_chainId" });
      if (chainId !== SEPOLIA_CHAIN_ID) {
        try {
          await provider.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: SEPOLIA_CHAIN_ID }]
          });
          chainId = SEPOLIA_CHAIN_ID;
        } catch {
          // User declined switch
        }
      }
      state.isSepolia = chainId === SEPOLIA_CHAIN_ID;
      updateWalletButton();

      if (provider.on && !boundProviders.has(provider)) {
        boundProviders.add(provider);
        provider.on("accountsChanged", (accs) => {
          state.walletAddress = accs[0] || null;
          updateWalletButton();
        });
        provider.on("chainChanged", (cid) => {
          state.isSepolia = cid === SEPOLIA_CHAIN_ID;
          updateWalletButton();
        });
      }
    } catch (err) {
      console.error(err);
    }
  });

  // Init
  const today = formatLocalDate();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 3);
  const defaultDate = formatLocalDate(futureDate);
  $("departureDate").min = today;
  $("departureDate").value = defaultDate;
  $("departureDate").addEventListener("input", () => {
    $("departureDateError").classList.add("hidden");
  });
  updateMetrics();
  updateQuote();
  renderPolicies();
})();
