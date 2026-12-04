import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";

const USDC = (amount: number) => ethers.parseUnits(amount.toString(), 6);

const Status = {
  FUNDING: 0,
  RAW_MATERIAL_PURCHASED: 1,
  PROCESSING: 2,
  DELIVERED_POD_VERIFIED: 3,
  SETTLED: 4,
} as const;

const TradeType = {
  DOMESTIC: 0,
  EXPORT: 1,
} as const;

describe("AgriTradeVault", function () {
  async function deployFixture() {
    const [owner, alice, bob] = await ethers.getSigners();

    const usdc = await ethers.deployContract("MockUSDC");
    const vault = await ethers.deployContract("AgriTradeVault", [await usdc.getAddress()]);

    return { owner, alice, bob, usdc, vault };
  }

  async function createCoffee(vault: Awaited<ReturnType<typeof deployFixture>>["vault"]) {
    await vault.createDeal(
      "Batch #01: Robusta Coffee Export",
      "Robusta Coffee",
      TradeType.EXPORT,
      USDC(100_000),
      250,
      14,
      "ipfs://po-batch-01"
    );
  }

  async function shipDeal(vault: Awaited<ReturnType<typeof deployFixture>>["vault"], dealId = 0) {
    await vault.advanceMilestone(dealId, Status.RAW_MATERIAL_PURCHASED, "ipfs://raw");
    await vault.advanceMilestone(dealId, Status.PROCESSING, "");
    await vault.advanceMilestone(dealId, Status.DELIVERED_POD_VERIFIED, "ipfs://bl");
  }

  it("mints Mock USDC with 6 decimals", async function () {
    const { usdc, alice } = await loadFixture(deployFixture);
    expect(await usdc.decimals()).to.equal(6);
    await usdc.mint(alice.address, USDC(10_000));
    expect(await usdc.balanceOf(alice.address)).to.equal(USDC(10_000));
  });

  it("lets only the owner create a deal inside the duration and yield bounds", async function () {
    const { vault, alice } = await loadFixture(deployFixture);

    await expect(
      vault.connect(alice).createDeal("Nope", "Coffee", TradeType.EXPORT, USDC(1), 250, 14, "ipfs://x")
    ).to.be.revertedWithCustomError(vault, "OwnableUnauthorizedAccount");

    await expect(vault.createDeal("Short", "Coffee", TradeType.EXPORT, USDC(1), 250, 6, "ipfs://x")).to.be.revertedWithCustomError(
      vault,
      "InvalidDuration"
    );
    await expect(vault.createDeal("Long", "Coffee", TradeType.EXPORT, USDC(1), 250, 22, "ipfs://x")).to.be.revertedWithCustomError(
      vault,
      "InvalidDuration"
    );
    await expect(vault.createDeal("Zero yield", "Coffee", TradeType.EXPORT, USDC(1), 0, 14, "ipfs://x")).to.be.revertedWithCustomError(
      vault,
      "InvalidYield"
    );
    await expect(vault.createDeal("High yield", "Coffee", TradeType.EXPORT, USDC(1), 1_001, 14, "ipfs://x")).to.be.revertedWithCustomError(
      vault,
      "InvalidYield"
    );
    await expect(vault.createDeal("No target", "Coffee", TradeType.DOMESTIC, 0, 250, 14, "ipfs://x")).to.be.revertedWithCustomError(
      vault,
      "InvalidAmount"
    );
    await expect(vault.createDeal("", "Coffee", TradeType.DOMESTIC, USDC(1), 250, 14, "ipfs://x")).to.be.revertedWithCustomError(
      vault,
      "InvalidAmount"
    );

    await expect(
      vault.createDeal(
        "Batch #01: Robusta Coffee Export",
        "Robusta Coffee",
        TradeType.EXPORT,
        USDC(100_000),
        250,
        14,
        "ipfs://po"
      )
    )
      .to.emit(vault, "DealCreated")
      .withArgs(0, "Batch #01: Robusta Coffee Export", "Robusta Coffee", TradeType.EXPORT, USDC(100_000), 250, 14, "ipfs://po");

    const deal = await vault.getDeal(0);
    expect(deal.tradeType).to.equal(TradeType.EXPORT);
    expect(deal.status).to.equal(Status.FUNDING);
    expect(deal.raisedAmount).to.equal(0);
    expect(await vault.dealCount()).to.equal(1);
    await expect(vault.getDeal(1)).to.be.revertedWithCustomError(vault, "DealNotFound");
  });

  it("accepts investments up to the target and records each LP share", async function () {
    const { vault, usdc, alice, bob } = await loadFixture(deployFixture);
    await createCoffee(vault);
    const vaultAddress = await vault.getAddress();

    await usdc.mint(alice.address, USDC(60_000));
    await usdc.mint(bob.address, USDC(50_000));
    await usdc.connect(alice).approve(vaultAddress, USDC(60_000));
    await usdc.connect(bob).approve(vaultAddress, USDC(50_000));

    await expect(vault.connect(alice).invest(0, 0)).to.be.revertedWithCustomError(vault, "InvalidAmount");
    await expect(vault.connect(alice).invest(9, USDC(1))).to.be.revertedWithCustomError(vault, "DealNotFound");

    await expect(vault.connect(alice).invest(0, USDC(60_000)))
      .to.emit(vault, "Invested")
      .withArgs(0, alice.address, USDC(60_000));
    await vault.connect(bob).invest(0, USDC(40_000));

    await expect(vault.connect(bob).invest(0, USDC(1))).to.be.revertedWithCustomError(vault, "CapExceeded");

    const deal = await vault.getDeal(0);
    expect(deal.raisedAmount).to.equal(USDC(100_000));
    expect(await vault.investments(0, alice.address)).to.equal(USDC(60_000));
    expect(await vault.investments(0, bob.address)).to.equal(USDC(40_000));
    expect(await usdc.balanceOf(vaultAddress)).to.equal(USDC(100_000));

    await vault.advanceMilestone(0, Status.RAW_MATERIAL_PURCHASED, "ipfs://raw");
    await expect(vault.connect(bob).invest(0, USDC(1))).to.be.revertedWithCustomError(vault, "InvalidStatus");
  });

  it("advances milestones one step at a time and keeps the previous document hash", async function () {
    const { vault, alice } = await loadFixture(deployFixture);
    await createCoffee(vault);

    await expect(
      vault.connect(alice).advanceMilestone(0, Status.RAW_MATERIAL_PURCHASED, "ipfs://raw")
    ).to.be.revertedWithCustomError(vault, "OwnableUnauthorizedAccount");

    await expect(vault.advanceMilestone(0, Status.PROCESSING, "ipfs://skip")).to.be.revertedWithCustomError(
      vault,
      "InvalidStatus"
    );

    await expect(vault.advanceMilestone(0, Status.RAW_MATERIAL_PURCHASED, "ipfs://raw"))
      .to.emit(vault, "MilestoneAdvanced")
      .withArgs(0, Status.RAW_MATERIAL_PURCHASED, "ipfs://raw");

    await vault.advanceMilestone(0, Status.PROCESSING, "");
    expect((await vault.getDeal(0)).ipfsDocHash).to.equal("ipfs://raw");

    await vault.advanceMilestone(0, Status.DELIVERED_POD_VERIFIED, "ipfs://bl");
    await expect(vault.advanceMilestone(0, Status.SETTLED, "ipfs://nope")).to.be.revertedWithCustomError(
      vault,
      "InvalidStatus"
    );
  });

  it("settles principal plus yield from the owner and pays each LP once", async function () {
    const { vault, usdc, owner, alice, bob } = await loadFixture(deployFixture);
    await createCoffee(vault);
    const vaultAddress = await vault.getAddress();

    await usdc.mint(alice.address, USDC(60_000));
    await usdc.mint(bob.address, USDC(40_000));
    await usdc.connect(alice).approve(vaultAddress, USDC(60_000));
    await usdc.connect(bob).approve(vaultAddress, USDC(40_000));
    await vault.connect(alice).invest(0, USDC(60_000));
    await vault.connect(bob).invest(0, USDC(40_000));

    await expect(vault.settleDeal(0)).to.be.revertedWithCustomError(vault, "InvalidStatus");

    await shipDeal(vault);

    const payoutPool = await vault.settlementAmount(USDC(100_000), 250);
    expect(payoutPool).to.equal(USDC(102_500));

    await usdc.mint(owner.address, payoutPool);
    await usdc.connect(owner).approve(vaultAddress, payoutPool);

    const ownerBefore = await usdc.balanceOf(owner.address);
    await expect(vault.settleDeal(0)).to.emit(vault, "DealSettled").withArgs(0, payoutPool);
    expect(await usdc.balanceOf(owner.address)).to.equal(ownerBefore - payoutPool);
    expect((await vault.getDeal(0)).status).to.equal(Status.SETTLED);
    expect(await vault.totalVolume()).to.equal(USDC(100_000));

    await expect(vault.settleDeal(0)).to.be.revertedWithCustomError(vault, "InvalidStatus");

    const alicePayout = await vault.settlementAmount(USDC(60_000), 250);
    const bobPayout = await vault.settlementAmount(USDC(40_000), 250);
    expect(alicePayout).to.equal(USDC(61_500));
    expect(bobPayout).to.equal(USDC(41_000));

    await expect(vault.connect(alice).claim(0)).to.emit(vault, "Claimed").withArgs(0, alice.address, alicePayout);
    expect(await usdc.balanceOf(alice.address)).to.equal(alicePayout);
    expect(await vault.claimed(0, alice.address)).to.equal(true);

    await expect(vault.connect(alice).claim(0)).to.be.revertedWithCustomError(vault, "AlreadyClaimed");

    const stranger = (await ethers.getSigners())[3];
    await expect(vault.connect(stranger).claim(0)).to.be.revertedWithCustomError(vault, "NothingToClaim");

    await vault.connect(bob).claim(0);
    expect(await usdc.balanceOf(bob.address)).to.equal(bobPayout);
    expect(await usdc.balanceOf(vaultAddress)).to.equal(USDC(100_000));
  });

  it("rejects settlement and claims when nothing was raised", async function () {
    const { vault, alice } = await loadFixture(deployFixture);
    await createCoffee(vault);
    await shipDeal(vault);

    await expect(vault.settleDeal(0)).to.be.revertedWithCustomError(vault, "NothingToSettle");
    await expect(vault.connect(alice).claim(0)).to.be.revertedWithCustomError(vault, "InvalidStatus");
  });

  it("blocks reentrant invest calls from the payment token", async function () {
    const { owner, alice } = await loadFixture(deployFixture);
    const token = await ethers.deployContract("MaliciousToken");
    const vault = await ethers.deployContract("AgriTradeVault", [await token.getAddress()]);

    await vault.createDeal("Reentrant batch", "Pepper", TradeType.EXPORT, USDC(10_000), 200, 7, "ipfs://po");
    await token.mint(alice.address, USDC(5_000));
    await token.connect(alice).approve(await vault.getAddress(), USDC(5_000));
    await token.connect(alice).configureAttack(await vault.getAddress(), 0, USDC(1_000));

    await expect(vault.connect(alice).invest(0, USDC(1_000))).to.be.revertedWithCustomError(
      vault,
      "ReentrancyGuardReentrantCall"
    );
    expect((await vault.getDeal(0)).raisedAmount).to.equal(0);
    expect(await token.balanceOf(alice.address)).to.equal(USDC(5_000));
    expect(owner.address).to.not.equal(ethers.ZeroAddress);
  });
});
