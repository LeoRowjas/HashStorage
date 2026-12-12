import type { ContractFunctionArgs, ContractFunctionName } from "viem";
import { useAccount, useConfig, useWriteContract } from "wagmi";
import { simulateContract } from "wagmi/actions";
import { useDeployedContractInfo, useSelectedNetwork } from ".";
import type { ContractAbi, ContractName, UseDeployedContractConfig } from "~~/utils/scaffold-eth/contract";

type WriteName = ContractFunctionName<ContractAbi, "nonpayable">;

// Let the page distinguish wallet approval from mining by returning the hash immediately.
export function useScaffoldWriteContract(config: UseDeployedContractConfig<ContractName>) {
  const wagmiConfig = useConfig();
  const { address, chainId } = useAccount();
  const selectedNetwork = useSelectedNetwork(config.chainId);
  const { data: contract } = useDeployedContractInfo(config);
  const tx = useWriteContract();

  async function writeContractAsync(variables: {
    functionName: WriteName;
    args: ContractFunctionArgs<ContractAbi, "nonpayable", WriteName>;
  }) {
    if (!contract || !address || chainId !== selectedNetwork.id) throw new Error("Network unavailable");
    const params = {
      address: contract.address,
      abi: contract.abi,
      account: address,
      chainId: selectedNetwork.id,
      ...variables,
    };
    await simulateContract(wagmiConfig, params);
    return tx.writeContractAsync(params);
  }

  return { ...tx, writeContractAsync };
}
