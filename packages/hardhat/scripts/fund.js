const { ethers } = require("ethers");

async function main() {
  const address = process.argv[2];
  if (!ethers.isAddress(address) || address === ethers.ZeroAddress) {
    throw new Error("Usage: npm run fund -- 0xYourLocalWalletAddress");
  }
  const rpc = new ethers.JsonRpcProvider("http://127.0.0.1:8545", 31337);
  const signer = await rpc.getSigner(0);
  const tx = await signer.sendTransaction({ to: address, value: ethers.parseEther("1") });
  await tx.wait();
  console.log("Sent 1 test ETH to", address, "on local Hardhat");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
