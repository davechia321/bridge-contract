const { expect } = require("chai");
const { ethers } = require("hardhat");
const { delay, fromBigNum, toBigNum, saveFiles, sign } = require("./utils.js");

// owner
var owner, userWallet, provider, chainId;
var bridgeContract;

// deploy mode
const isDeploy = true;
const isTesting = false;

var addresses = {};
try {
  const addressesJson = require("../build/addresses.json");
  addresses = addressesJson;
} catch (err) {
}

// Check deployer info
describe("Create UserWallet", function () {
  it("Create account", async function () {
    [owner, userWallet] = await ethers.getSigners();
    provider = ethers.provider;

    chainId = (await provider.getNetwork()).chainId;
    let balance = await provider.getBalance(owner.address);
    console.log(owner.address, userWallet.address, chainId, fromBigNum(balance));
  });
});

// Deply contract
describe("deploy contract", function () {
  it("deploy bridge contract", async function () {
    const Factory = await ethers.getContractFactory("Bridge");
    if (isDeploy) {
      bridgeContract = await Factory.deploy();
      await bridgeContract.deployed();
    } else {
      bridgeContract = Factory.attach(addresses[chainId].bridge)
    }
  });
});

/**
 * Bridge Testing
 */
if (isTesting) {
  let testToken = { address: "" }

  // Deploy test environment
  describe("deploy test contract and initial config", function () {
    it("deploy token", async function () {
      const Factory = await ethers.getContractFactory("Token");
      testToken = await Factory.deploy(toBigNum(1e10), "tTestToken", "TT")
      await testToken.deployed()
    });
    it("initial config", async () => {
      var tx = await owner.sendTransaction({ to: bridgeContract.address, value: toBigNum(1) })
      await tx.wait()
    })
  });

  // bridge feature testing
  describe("bridge contract test", function () {
    it("deposit ", async () => {
      // approve 1000 TT token
      var tx = await testToken.approve(bridgeContract.address, toBigNum(1000));
      await tx.wait();
      // deposit 1000 TT token
      await expect(bridgeContract.deposit(testToken.address, toBigNum(1000), "1"))
        .to.emit(bridgeContract, "Deposited")
        .withArgs(owner.address, testToken.address, toBigNum(1000), "1");
    });
    it("deposit ETH", async () => {
      // deposit 1 ETH
      await expect(bridgeContract.depositETH(toBigNum(1), "1", { value: toBigNum(1) }))
        .to.emit(bridgeContract, "Deposited")
        .withArgs(owner.address, ethers.constants.AddressZero, toBigNum(1), "1");
    });

    it("withdraw test", async function () {
      let data = {
        tokens: [testToken.address, ethers.constants.AddressZero],
        tos: [userWallet.address, userWallet.address],
        amounts: [toBigNum(1000), toBigNum(1)]
      }
      var tx = await bridgeContract.multiSend(data.tokens, data.tos, data.amounts);
      await tx.wait();
    });
  });
}

describe("Save contracts", function () {
  it("save abis", async function () {
    const abis = {
      bridge: artifacts.readArtifactSync("Bridge").abi,
      ERC20: artifacts.readArtifactSync("Token").abi
    };
    await saveFiles("abis.json", JSON.stringify(abis, undefined, 4));
  });
  it("save addresses", async function () {

    addresses = {
      ...addresses,
      [chainId]: {
        bridge: bridgeContract.address
      }
    };
    await saveFiles(
      `addresses.json`,
      JSON.stringify(addresses, undefined, 4)
    );
  });
});