import { hardhat } from "viem/chains";

export const network = {
  ...hardhat,
  rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } },
} as const;

const scaffoldConfig = {
  targetNetworks: [network],
  pollingInterval: 2500,
} as const;

export default scaffoldConfig;
