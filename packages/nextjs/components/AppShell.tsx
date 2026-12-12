"use client";

import { createContext, ReactNode, useContext, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Hash, LogOut, Wallet, Boxes } from "lucide-react";
import { WagmiProvider, useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import type { Hex } from "viem";
import { network } from "~~/scaffold.config";
import { wagmiConfig } from "~~/services/web3/wagmiConfig";
import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import deployedContracts from "~~/contracts/deployedContracts";

export type DocumentInfo = { name: string; size: number; digest: Hex };
const Selection = createContext<{
  file?: DocumentInfo;
  select: (file?: DocumentInfo) => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
} | null>(null);

export const useSelection = () => useContext(Selection)!;
const short = (value: string) => value.slice(0, 6) + "…" + value.slice(-4);

export function WalletButton() {
  const { address, chainId, connector: activeWallet } = useAccount();
  const { connectAsync, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChainAsync, isPending: switching } = useSwitchChain();
  const [error, setError] = useState("");
  const wrongChain = address && chainId !== network.id;
  const { busy } = useSelection();

  async function handleWallet() {
    setError("");
    try {
      if (wrongChain) return await switchChainAsync({ chainId: network.id });
      if (address) return disconnect();
      const metaMask = connectors.find((c) => c.id === "io.metamask") ?? connectors[0];
      const connector = (await metaMask.getProvider())
        ? metaMask
        : connectors.find((c) => c.id === "injected");
      if (!connector || !(await connector.getProvider())) {
        return setError("Установите расширение MetaMask и обновите страницу.");
      }
      await connectAsync({ connector });
    } catch {
      setError(
        wrongChain
          ? "Выберите сеть Hardhat (31337) в кошельке."
          : "Подключение не выполнено. Проверьте кошелёк.",
      );
    }
  }

  return (
    <div className="wallet">
      <button
        className="primary"
        onClick={handleWallet}
        disabled={busy || isPending || switching}
        title={address && !wrongChain ? "Отключить кошелёк" : undefined}
      >
        <Wallet size={18} />
        {isPending || switching ? (
          "Подключение…"
        ) : wrongChain ? (
          "Перейти в Hardhat"
        ) : address ? (
          <span className="account">
            {activeWallet?.name}
            <span>{short(address)}</span>
          </span>
        ) : (
          "Подключить кошелёк"
        )}
        {address && !wrongChain && <LogOut size={15} />}
      </button>
      {error && (
        <button className="notice" role="alert" onClick={() => setError("")}>
          {error} ×
        </button>
      )}
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { busy } = useSelection();
  const count = useScaffoldReadContract({
    contractName: "HashStorage",
    functionName: "totalRecords",
    query: { retry: false, refetchInterval: 5000 },
  });
  const contract = deployedContracts[network.id].HashStorage.address;
  const online = count.data !== undefined && !count.isError;

  return (
    <>
      <header>
        <div className="wrap bar">
          <div className="brand">
            <span>
              <Hash strokeWidth={3} />
            </span>
            HashStorage
          </div>
          <nav>
            {[
              ["/", "Проверка"],
              ["/register", "Регистрация"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                aria-disabled={busy}
                onClick={(e) => {
                  if (busy) e.preventDefault();
                }}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="chain">
            <i className={online ? "online" : ""} />
            Сеть {network.name}
          </div>
          <WalletButton />
        </div>
      </header>
      <main className="wrap">{children}</main>
      <footer className="wrap">
        <Boxes size={18} /> Реестр Ethereum
        <span>
          Записей в сети <b>{online ? String(count.data) : "—"}</b>
        </span>
        <span title={contract}>
          Контракт <code>{short(contract)}</code>
        </span>
      </footer>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient());
  const [file, select] = useState<DocumentInfo>();
  const [busy, setBusy] = useState(false);
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={client}>
        <Selection.Provider value={{ file, select, busy, setBusy }}>
          <Frame>{children}</Frame>
        </Selection.Provider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
