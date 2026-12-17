// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ShieldFiPolicy
 * @notice Decentralized parametric flight delay insurance on Ethereum Sepolia.
 *         Requires a minimum 150% pool solvency ratio and dual-oracle consensus
 *         (FlightAware + AviationStack) before releasing instant payouts.
 *         Routes 92% of each premium to the underwriting liquidity pool and
 *         8% to the Aragon DAO treasury as protocol revenue.
 * @dev MVP contract for VSE Prague Bitcoin & Blockchain (Group 2: ShieldFi).
 */
contract ShieldFiPolicy {
    uint256 public constant MIN_SOLVENCY_BPS = 15000; // 150.00% reserve-to-liability ratio
    uint256 public constant PROTOCOL_FEE_BPS = 800;   // 8.00% protocol fee to Aragon DAO
    uint256 public constant BPS_DENOMINATOR = 10000;
    uint256 public constant PAYOUT_THRESHOLD_MINUTES = 120; // 2+ hour delay triggers payout

    address public daoGovernor;
    address public flightAwareOracle;
    address public aviationStackOracle;

    uint256 public totalLiquidity;
    uint256 public activeExposure;
    uint256 public daoTreasuryBalance;
    uint256 public nextPolicyId = 1;

    enum PolicyStatus {
        Active,
        PaidOut,
        Expired
    }

    struct Policy {
        uint256 id;
        address policyholder;
        string flightNumber;
        uint64 departureTimestamp;
        uint256 premiumPaid;
        uint256 maxPayout;
        bool flightAwareConfirmed;
        bool aviationStackConfirmed;
        uint16 recordedDelayMinutes;
        PolicyStatus status;
    }

    mapping(uint256 => Policy) public policies;
    mapping(address => uint256) public lpBalances;

    event LiquidityDeposited(address indexed provider, uint256 amount, uint256 newTotalLiquidity);
    event LiquidityWithdrawn(address indexed provider, uint256 amount, uint256 newTotalLiquidity);
    event PolicyPurchased(
        uint256 indexed policyId,
        address indexed policyholder,
        string flightNumber,
        uint256 premiumPaid,
        uint256 daoFee,
        uint256 maxPayout
    );
    event OracleReported(uint256 indexed policyId, string oracleSource, uint16 delayMinutes);
    event PayoutExecuted(uint256 indexed policyId, address indexed policyholder, uint256 payoutAmount);
    event DaoFeesWithdrawn(address indexed governor, uint256 amount);

    modifier onlyGovernor() {
        require(msg.sender == daoGovernor, "Only Aragon DAO governor");
        _;
    }

    constructor(
        address _daoGovernor,
        address _flightAwareOracle,
        address _aviationStackOracle
    ) {
        require(_daoGovernor != address(0), "Invalid governor");
        daoGovernor = _daoGovernor;
        flightAwareOracle = _flightAwareOracle;
        aviationStackOracle = _aviationStackOracle;
    }

    /**
     * @notice Returns the current pool solvency ratio in basis points (15000 = 150%).
     */
    function getSolvencyBps() public view returns (uint256) {
        if (activeExposure == 0) {
            return type(uint256).max;
        }
        return (totalLiquidity * BPS_DENOMINATOR) / activeExposure;
    }

    /**
     * @notice Checks whether adding `additionalExposure` keeps the pool at >= 150% solvency.
     */
    function canUnderwrite(uint256 additionalExposure) public view returns (bool) {
        uint256 projectedExposure = activeExposure + additionalExposure;
        if (projectedExposure == 0) return true;
        return (totalLiquidity * BPS_DENOMINATOR) >= (projectedExposure * MIN_SOLVENCY_BPS);
    }

    /**
     * @notice Stake ETH into the ShieldFi underwriting liquidity pool.
     */
    function depositLiquidity() external payable {
        require(msg.value > 0, "Deposit must be > 0");
        lpBalances[msg.sender] += msg.value;
        totalLiquidity += msg.value;
        emit LiquidityDeposited(msg.sender, msg.value, totalLiquidity);
    }

    /**
     * @notice Withdraw staked liquidity if doing so preserves the 150% solvency floor.
     */
    function withdrawLiquidity(uint256 amount) external {
        require(amount > 0 && lpBalances[msg.sender] >= amount, "Insufficient LP balance");
        uint256 remainingLiquidity = totalLiquidity - amount;
        require(
            activeExposure == 0 ||
                (remainingLiquidity * BPS_DENOMINATOR) >= (activeExposure * MIN_SOLVENCY_BPS),
            "Withdrawal breaches 150% solvency"
        );

        lpBalances[msg.sender] -= amount;
        totalLiquidity = remainingLiquidity;

        (bool sent, ) = payable(msg.sender).call{value: amount}("");
        require(sent, "ETH transfer failed");

        emit LiquidityWithdrawn(msg.sender, amount, totalLiquidity);
    }

    /**
     * @notice Purchase a parametric flight delay policy.
     *         92% of the premium enters the LP pool; 8% accrues to the Aragon DAO treasury.
     * @param flightNumber IATA flight code (e.g., "OK191", "LH1397").
     * @param departureTimestamp Scheduled departure Unix timestamp.
     * @param maxPayout Coverage payout amount in wei.
     */
    function purchasePolicy(
        string calldata flightNumber,
        uint64 departureTimestamp,
        uint256 maxPayout
    ) external payable returns (uint256 policyId) {
        require(msg.value > 0, "Premium required");
        require(maxPayout > msg.value, "Payout must exceed premium");
        require(departureTimestamp > block.timestamp, "Flight must be in future");

        uint256 daoFee = (msg.value * PROTOCOL_FEE_BPS) / BPS_DENOMINATOR;
        uint256 poolShare = msg.value - daoFee;

        // Check solvency including the incoming pool share
        uint256 projectedLiquidity = totalLiquidity + poolShare;
        uint256 projectedExposure = activeExposure + maxPayout;
        require(
            (projectedLiquidity * BPS_DENOMINATOR) >= (projectedExposure * MIN_SOLVENCY_BPS),
            "Pool solvency below 150% threshold"
        );

        policyId = nextPolicyId++;
        daoTreasuryBalance += daoFee;
        totalLiquidity = projectedLiquidity;
        activeExposure = projectedExposure;

        policies[policyId] = Policy({
            id: policyId,
            policyholder: msg.sender,
            flightNumber: flightNumber,
            departureTimestamp: departureTimestamp,
            premiumPaid: msg.value,
            maxPayout: maxPayout,
            flightAwareConfirmed: false,
            aviationStackConfirmed: false,
            recordedDelayMinutes: 0,
            status: PolicyStatus.Active
        });

        emit PolicyPurchased(policyId, msg.sender, flightNumber, msg.value, daoFee, maxPayout);
    }

    /**
     * @notice Submit delay verification from one of the two authorized oracle feeds.
     *         Once both FlightAware and AviationStack confirm >= 120 min delay,
     *         the payout executes automatically in the same transaction.
     */
    function submitOracleReport(uint256 policyId, uint16 delayMinutes) external {
        Policy storage policy = policies[policyId];
        require(policy.status == PolicyStatus.Active, "Policy not active");
        require(
            msg.sender == flightAwareOracle || msg.sender == aviationStackOracle,
            "Unauthorized oracle"
        );

        if (msg.sender == flightAwareOracle) {
            policy.flightAwareConfirmed = delayMinutes >= PAYOUT_THRESHOLD_MINUTES;
            emit OracleReported(policyId, "FlightAware", delayMinutes);
        } else {
            policy.aviationStackConfirmed = delayMinutes >= PAYOUT_THRESHOLD_MINUTES;
            emit OracleReported(policyId, "AviationStack", delayMinutes);
        }

        if (delayMinutes > policy.recordedDelayMinutes) {
            policy.recordedDelayMinutes = delayMinutes;
        }

        if (policy.flightAwareConfirmed && policy.aviationStackConfirmed) {
            _executePayout(policy);
        }
    }

    /**
     * @notice Expire a policy after departure if no qualifying delay occurred.
     */
    function expirePolicy(uint256 policyId) external {
        Policy storage policy = policies[policyId];
        require(policy.status == PolicyStatus.Active, "Policy not active");
        require(block.timestamp > policy.departureTimestamp + 6 hours, "Settlement window open");

        policy.status = PolicyStatus.Expired;
        activeExposure -= policy.maxPayout;
    }

    /**
     * @notice Allows the Aragon DAO governor to withdraw accumulated protocol fees.
     */
    function withdrawProtocolFees() external onlyGovernor {
        uint256 amount = daoTreasuryBalance;
        require(amount > 0, "No fees available");
        daoTreasuryBalance = 0;

        (bool sent, ) = payable(daoGovernor).call{value: amount}("");
        require(sent, "Fee transfer failed");

        emit DaoFeesWithdrawn(daoGovernor, amount);
    }

    function updateOracles(address _flightAware, address _aviationStack) external onlyGovernor {
        flightAwareOracle = _flightAware;
        aviationStackOracle = _aviationStack;
    }

    function _executePayout(Policy storage policy) internal {
        policy.status = PolicyStatus.PaidOut;
        uint256 payout = policy.maxPayout;
        activeExposure -= payout;
        totalLiquidity -= payout;

        (bool sent, ) = payable(policy.policyholder).call{value: payout}("");
        require(sent, "Payout transfer failed");

        emit PayoutExecuted(policy.id, policy.policyholder, payout);
    }
}
