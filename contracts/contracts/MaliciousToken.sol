// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

interface IVaultInvest {
    function invest(uint256 dealId, uint256 amount) external;
}

/// @dev Test-only token. Reenters AgriTradeVault.invest from transferFrom.
contract MaliciousToken is ERC20 {
    address public vault;
    bool public attack;
    uint256 public attackDealId;
    uint256 public attackAmount;

    constructor() ERC20("Malicious USD", "mUSD") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function configureAttack(address vault_, uint256 dealId, uint256 amount) external {
        vault = vault_;
        attackDealId = dealId;
        attackAmount = amount;
        attack = true;
    }

    function transferFrom(address from, address to, uint256 amount) public override returns (bool) {
        bool ok = super.transferFrom(from, to, amount);
        if (attack) {
            attack = false;
            IVaultInvest(vault).invest(attackDealId, attackAmount);
        }
        return ok;
    }
}
