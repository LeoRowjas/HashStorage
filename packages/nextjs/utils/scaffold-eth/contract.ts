import type { Abi, ContractFunctionName } from "viem";
import type { ContractFunctionArgs, ContractFunctionReturnType } from "viem";
import type { AllowedChainIds } from ".";
import deployedContracts from "~~/contracts/deployedContracts";

export const contracts = deployedContracts;
type Contracts = typeof contracts[AllowedChainIds];
export type ContractName = keyof Contracts;
export type Contract<Name extends ContractName> = Contracts[Name];
export type ContractAbi<Name extends ContractName = ContractName> = Contract<Name>["abi"];
export type UseDeployedContractConfig<Name extends ContractName> = {
  contractName: Name;
  chainId?: AllowedChainIds;
};

type Read = "view" | "pure";
export type AbiFunctionReturnType<A extends Abi, F extends ContractFunctionName<A, Read>> =
  ContractFunctionReturnType<A, Read, F>;
type OptionalArgs<T> = { [K in keyof T]: T[K] | undefined };

export type UseScaffoldReadConfig<
  Name extends ContractName,
  F extends ContractFunctionName<ContractAbi<Name>, Read>,
> = UseDeployedContractConfig<Name> & {
  functionName: F;
  watch?: boolean;
  query?: { retry?: boolean; refetchInterval?: number };
  args?: OptionalArgs<ContractFunctionArgs<ContractAbi<Name>, Read, F>>;
};
