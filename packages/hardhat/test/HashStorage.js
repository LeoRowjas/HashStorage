const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("HashStorage", function () {
  const digest = ethers.sha256(ethers.toUtf8Bytes("abc"));
  let registry, alice, bob;

  beforeEach(async function () {
    [alice, bob] = await ethers.getSigners();
    registry = await ethers.deployContract("HashStorage");
    await registry.waitForDeployment();
  });

  it("returns a zero record for an unknown file", async function () {
    expect(await registry.getRecord(digest)).to.deep.equal([ethers.ZeroAddress, 0n, 0n]);
    expect(await registry.totalRecords()).to.equal(0n);
  });

  it("stores the sender, timestamp and height of the registration block", async function () {
    const receipt = await (await registry.connect(bob).registerHash(digest)).wait();
    const block = await receipt.getBlock();
    const record = await registry.getRecord(digest);
    expect(record.registrant).to.equal(bob.address);
    expect(record.registeredAt).to.equal(block.timestamp);
    expect(record.blockNumber).to.equal(block.number);
    expect(await registry.totalRecords()).to.equal(1n);
  });

  it("emits HashRegistered with the digest, sender and block timestamp", async function () {
    const tx = await registry.registerHash(digest);
    const block = await (await tx.wait()).getBlock();
    await expect(tx).to.emit(registry, "HashRegistered").withArgs(digest, alice.address, block.timestamp);
  });

  it("rejects a zero digest without incrementing the counter", async function () {
    await expect(registry.registerHash(ethers.ZeroHash)).to.be.revertedWith("Empty digest");
    expect(await registry.totalRecords()).to.equal(0n);
  });

  it("keeps the first record when either account retries", async function () {
    await registry.registerHash(digest);
    const first = await registry.getRecord(digest);
    for (const signer of [alice, bob]) {
      await expect(registry.connect(signer).registerHash(digest)).to.be.revertedWith("Already registered");
    }
    expect(await registry.getRecord(digest)).to.deep.equal(first);
    expect(await registry.totalRecords()).to.equal(1n);
  });

  it("distinguishes a single changed byte and allows independent registrations", async function () {
    const changed = ethers.sha256(ethers.toUtf8Bytes("abd"));
    await registry.registerHash(digest);
    expect((await registry.getRecord(changed)).registrant).to.equal(ethers.ZeroAddress);
    await registry.connect(bob).registerHash(changed);
    expect((await registry.getRecord(digest)).registrant).to.equal(alice.address);
    expect((await registry.getRecord(changed)).registrant).to.equal(bob.address);
    expect(await registry.totalRecords()).to.equal(2n);
  });
});
