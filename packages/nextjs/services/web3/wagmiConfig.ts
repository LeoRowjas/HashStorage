import { createConfig, http, injected } from "wagmi";
import scaffoldConfig, { network } from "~~/scaffold.config";

export const wagmiConfig = createConfig({
  chains: scaffoldConfig.targetNetworks,
  connectors: [injected({ target: "metaMask", shimDisconnect: true }), injected()],
  transports: { [network.id]: http(undefined, { retryCount: 1 }) },
  pollingInterval: scaffoldConfig.pollingInterval,
  ssr: true,
});
