"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Hash,
  ArrowRight,
  BadgeCheck,
  FileSearch,
  Fingerprint,
  LoaderCircle,
  ShieldCheck,
  SearchX,
} from "lucide-react";
import { useAccount, usePublicClient } from "wagmi";
import { BaseError, Hex, parseEventLogs, UnauthorizedProviderError, zeroAddress } from "viem";
import {
  useDeployedContractInfo,
  useScaffoldReadContract,
  useScaffoldWriteContract,
} from "~~/hooks/scaffold-eth";
import { network } from "~~/scaffold.config";
import { useSelection, WalletButton } from "./AppShell";
import { CopyValue, FilePanel } from "./FilePanel";

type Mode = "check" | "register";
const contractName = "HashStorage";

function Pending({ text }: { text: string }) {
  return (
    <div className="status">
      <LoaderCircle className="spin" />
      {text}
    </div>
  );
}

function Result({ mode, digest }: { mode: Mode; digest: Hex }) {
  const { data: contract, isLoading } = useDeployedContractInfo({ contractName });
  const { address, chainId } = useAccount();
  const { setBusy } = useSelection();
  const client = usePublicClient({ chainId: network.id });
  const { writeContractAsync, isPending } = useScaffoldWriteContract({ contractName });
  const { data, isError, refetch } = useScaffoldReadContract({
    contractName,
    functionName: "getRecord",
    args: [digest],
    query: { retry: false, refetchInterval: 5000 },
  });
  const [step, setStep] = useState<"idle" | "sign" | "mine" | "done">("idle");
  const [hash, setHash] = useState<Hex>();
  const [error, setError] = useState("");

  async function register() {
    if (!contract || !client || !address) return;
    setBusy(true);
    setStep("sign");
    setError("");
    setHash(undefined);
    let submitted = false;
    try {
      const tx = await writeContractAsync({ functionName: "registerHash", args: [digest] });
      submitted = true;
      setHash(tx);
      setStep("mine");
      const receipt = await client.waitForTransactionReceipt({ hash: tx, timeout: 90000 });
      setHash(receipt.transactionHash);
      const events = parseEventLogs({ abi: contract.abi, logs: receipt.logs, eventName: "HashRegistered" });
      if (
        receipt.status !== "success" ||
        !events.some(
          (e) =>
            e.address.toLowerCase() === contract.address.toLowerCase() &&
            e.args.digest === digest &&
            e.args.registrant.toLowerCase() === address.toLowerCase(),
        )
      ) {
        setError("Транзакция не зарегистрировала хеш. Проверьте её в кошельке.");
        setStep("idle");
      } else {
        setStep("done");
      }
      await refetch();
    } catch (e) {
      const message = e instanceof BaseError ? e.message : String(e);
      const unauthorized =
        e instanceof BaseError && e.walk((cause) => cause instanceof UnauthorizedProviderError);
      setError(
        submitted
          ? "Нет подтверждения. Проверьте статус в кошельке перед повторной отправкой."
          : /rejected|denied|4001/i.test(message)
            ? "Подпись отклонена. Транзакция не отправлена."
            : unauthorized || /not been authorized|unauthorized/i.test(message)
              ? "Кошелёк не разрешил операцию. Отключите его и подключите заново в сети Hardhat."
              : /insufficient funds/i.test(message)
                ? "Недостаточно тестовых ETH для оплаты газа."
                : "Не удалось отправить транзакцию. Проверьте сеть и баланс кошелька.",
      );
      setStep("idle");
      void refetch();
    } finally {
      setBusy(false);
    }
  }

  if (step === "sign")
    return <Pending text={isPending ? "Подтвердите операцию в кошельке" : "Проверяем транзакцию…"} />;
  if (step === "mine")
    return (
      <>
        <Pending text="Ожидаем включения в блок…" />
        {hash && <CopyValue value={hash} />}
      </>
    );
  if (step === "done" && hash)
    return (
      <>
        <div className="status success">
          <BadgeCheck />
          Хеш зарегистрирован
        </div>
        <div className="label">Хеш транзакции</div>
        <CopyValue value={hash} />
        <Link href="/" className="action">
          Проверить запись <ArrowRight />
        </Link>
      </>
    );
  if (isLoading) return <Pending text="Подключаемся к сети…" />;
  if (!contract || isError)
    return (
      <p className="error" role="alert">
        Реестр недоступен. Проверьте, запущена ли сеть Hardhat и развёрнут ли контракт.
      </p>
    );
  if (!data) return <Pending text="Ищем хеш в реестре…" />;
  if (data.registrant !== zeroAddress)
    return (
      <>
        <div className="status success">
          <ShieldCheck />
          {mode === "check" ? "Совпадение найдено" : "Хеш уже зарегистрирован"}
        </div>
        <div className="details">
          <div>
            <span className="label">Дата и время (UTC)</span>
            {new Date(Number(data.registeredAt) * 1000).toLocaleString("ru-RU", { timeZone: "UTC" })}
          </div>
          <div>
            <span className="label">Блок</span>#{String(data.blockNumber)}
          </div>
        </div>
        <div className="label">Адрес отправителя</div>
        <CopyValue value={data.registrant} />
        {mode === "register" && <small>Повторная запись недоступна.</small>}
      </>
    );
  if (mode === "check")
    return (
      <>
        <div className="status absent">
          <SearchX />
          Хеш не найден
        </div>
        <p>В этой сети пока нет записи для выбранной версии файла.</p>
        <Link href="/register" className="action">
          Зарегистрировать хеш <ArrowRight />
        </Link>
      </>
    );
  return (
    <>
      <div className="status">
        <Fingerprint />
        Хеш доступен для записи
      </div>
      <p>В реестре останутся хеш, адрес кошелька и данные блока. Изменить запись нельзя.</p>
      {error && (
        <div role="alert" className="error">
          {error}
          {hash && <CopyValue value={hash} />}
        </div>
      )}
      {!address || chainId !== network.id ? (
        <WalletButton />
      ) : (
        <button className="action" onClick={register}>
          Зарегистрировать хеш <ArrowRight />
        </button>
      )}
    </>
  );
}

export function Registry({ mode }: { mode: Mode }) {
  const check = mode === "check";
  const { file } = useSelection();
  return (
    <>
      <div className="intro">
        <div>
          <h1>{check ? "Проверка документа" : "Регистрация документа"}</h1>
          <p>
            {check
              ? "Узнайте, когда хеш файла впервые появился в блокчейне."
              : "Зафиксируйте хеш файла в блокчейне с помощью кошелька."}
          </p>
        </div>
        <div className="stack" aria-hidden="true">
          <i />
          <i />
          <i>
            <Hash size={46} strokeWidth={2.8} />
          </i>
        </div>
      </div>
      <div className="panels">
        <FilePanel />
        <section className="panel" aria-live="polite">
          <h2>
            <span>02</span>
            {check ? "Результат проверки" : "Запись в блокчейн"}
          </h2>
          {file ? (
            <Result mode={mode} digest={file.digest} key={file.digest} />
          ) : (
            <div className="empty">
              <FileSearch size={50} strokeWidth={1.4} />
              <strong>Ожидаем документ</strong>
              <small>{check ? "Проверка начнётся автоматически" : "Сначала вычислим хеш SHA-256"}</small>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
