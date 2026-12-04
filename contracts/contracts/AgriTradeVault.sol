// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title AgriTradeVault
/// @notice Short-cycle agricultural trade pools funded in Mock USDC.
///         LPs deposit during FUNDING and claim principal plus fixed yield after buyer settlement.
contract AgriTradeVault is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant MIN_DURATION_DAYS = 7;
    uint256 public constant MAX_DURATION_DAYS = 21;
    uint256 public constant MAX_YIELD_BPS = 1_000;
    uint256 public constant BPS_DENOMINATOR = 10_000;

    enum TradeType {
        DOMESTIC,
        EXPORT
    }

    enum Status {
        FUNDING,
        RAW_MATERIAL_PURCHASED,
        PROCESSING,
        DELIVERED_POD_VERIFIED,
        SETTLED
    }

    struct Deal {
        uint256 id;
        string name;
        string commodity;
        TradeType tradeType;
        uint256 targetAmount;
        uint256 raisedAmount;
        uint256 yieldBps;
        uint256 durationDays;
        Status status;
        string ipfsDocHash;
        uint256 createdAt;
    }

    IERC20 public immutable usdc;

    uint256 public dealCount;
    /// @notice Sum of principal settled across all deals.
    uint256 public totalVolume;

    mapping(uint256 => Deal) private _deals;
    mapping(uint256 => mapping(address => uint256)) public investments;
    mapping(uint256 => mapping(address => bool)) public claimed;

    event DealCreated(
        uint256 indexed id,
        string name,
        string commodity,
        TradeType tradeType,
        uint256 targetAmount,
        uint256 yieldBps,
        uint256 durationDays,
        string ipfsDocHash
    );
    event Invested(uint256 indexed dealId, address indexed investor, uint256 amount);
    event MilestoneAdvanced(uint256 indexed dealId, Status status, string ipfsDocHash);
    event DealSettled(uint256 indexed dealId, uint256 payoutPool);
    event Claimed(uint256 indexed dealId, address indexed investor, uint256 payout);

    error InvalidDuration();
    error InvalidYield();
    error InvalidAmount();
    error InvalidStatus();
    error DealNotFound();
    error CapExceeded();
    error NothingToSettle();
    error AlreadyClaimed();
    error NothingToClaim();

    constructor(address usdc_) Ownable(msg.sender) {
        if (usdc_ == address(0)) revert InvalidAmount();
        usdc = IERC20(usdc_);
    }

    function createDeal(
        string calldata name,
        string calldata commodity,
        TradeType tradeType,
        uint256 targetAmount,
        uint256 yieldBps,
        uint256 durationDays,
        string calldata ipfsDocHash
    ) external onlyOwner returns (uint256 id) {
        if (durationDays < MIN_DURATION_DAYS || durationDays > MAX_DURATION_DAYS) revert InvalidDuration();
        if (yieldBps == 0 || yieldBps > MAX_YIELD_BPS) revert InvalidYield();
        if (targetAmount == 0 || bytes(name).length == 0 || bytes(commodity).length == 0) revert InvalidAmount();

        id = dealCount;
        dealCount = id + 1;

        _deals[id] = Deal({
            id: id,
            name: name,
            commodity: commodity,
            tradeType: tradeType,
            targetAmount: targetAmount,
            raisedAmount: 0,
            yieldBps: yieldBps,
            durationDays: durationDays,
            status: Status.FUNDING,
            ipfsDocHash: ipfsDocHash,
            createdAt: block.timestamp
        });

        emit DealCreated(id, name, commodity, tradeType, targetAmount, yieldBps, durationDays, ipfsDocHash);
    }

    function invest(uint256 dealId, uint256 amount) external nonReentrant {
        if (dealId >= dealCount) revert DealNotFound();
        Deal storage deal = _deals[dealId];
        if (deal.status != Status.FUNDING) revert InvalidStatus();
        if (amount == 0) revert InvalidAmount();
        if (deal.raisedAmount + amount > deal.targetAmount) revert CapExceeded();

        deal.raisedAmount += amount;
        investments[dealId][msg.sender] += amount;
        usdc.safeTransferFrom(msg.sender, address(this), amount);

        emit Invested(dealId, msg.sender, amount);
    }

    /// @notice Move a deal forward exactly one physical milestone. SETTLED is only set by settleDeal.
    function advanceMilestone(uint256 dealId, Status newStatus, string calldata docHash) external onlyOwner {
        if (dealId >= dealCount) revert DealNotFound();
        Deal storage deal = _deals[dealId];
        if (newStatus == Status.SETTLED || uint8(newStatus) != uint8(deal.status) + 1) revert InvalidStatus();

        deal.status = newStatus;
        if (bytes(docHash).length > 0) {
            deal.ipfsDocHash = docHash;
        }

        emit MilestoneAdvanced(dealId, newStatus, deal.ipfsDocHash);
    }

    function settleDeal(uint256 dealId) external onlyOwner nonReentrant {
        if (dealId >= dealCount) revert DealNotFound();
        Deal storage deal = _deals[dealId];
        if (deal.status != Status.DELIVERED_POD_VERIFIED) revert InvalidStatus();
        if (deal.raisedAmount == 0) revert NothingToSettle();

        uint256 payoutPool = settlementAmount(deal.raisedAmount, deal.yieldBps);
        usdc.safeTransferFrom(msg.sender, address(this), payoutPool);
        deal.status = Status.SETTLED;
        totalVolume += deal.raisedAmount;

        emit DealSettled(dealId, payoutPool);
    }

    function claim(uint256 dealId) external nonReentrant {
        if (dealId >= dealCount) revert DealNotFound();
        Deal storage deal = _deals[dealId];
        if (deal.status != Status.SETTLED) revert InvalidStatus();

        uint256 investment = investments[dealId][msg.sender];
        if (investment == 0) revert NothingToClaim();
        if (claimed[dealId][msg.sender]) revert AlreadyClaimed();

        claimed[dealId][msg.sender] = true;
        uint256 payout = settlementAmount(investment, deal.yieldBps);
        usdc.safeTransfer(msg.sender, payout);

        emit Claimed(dealId, msg.sender, payout);
    }

    function getDeal(uint256 dealId) external view returns (Deal memory) {
        if (dealId >= dealCount) revert DealNotFound();
        return _deals[dealId];
    }

    function settlementAmount(uint256 principal, uint256 yieldBps) public pure returns (uint256) {
        return (principal * (BPS_DENOMINATOR + yieldBps)) / BPS_DENOMINATOR;
    }
}
