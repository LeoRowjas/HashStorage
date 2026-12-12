"use client";

import { useRef, useState } from "react";
import { Check, Copy, FileText, LockKeyhole, Upload, X } from "lucide-react";
import { toHex } from "viem";
import { useSelection } from "./AppShell";

export function CopyValue({ value }: { value: string }) {
  const [state, setState] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("ok");
    } catch {
      setState("error");
    }
    setTimeout(() => setState(""), 2000);
  }
  return (
    <div className="value">
      <code>{value}</code>
      <button onClick={copy} aria-label="Скопировать" title="Скопировать">
        {state === "ok" ? <Check size={17} /> : <Copy size={17} />}
      </button>
      {state === "error" && <small role="alert">Скопируйте значение вручную</small>}
    </div>
  );
}

export function FilePanel() {
  const { file, select, busy } = useSelection();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);

  async function read(files: FileList | null) {
    if (!files?.length || busy || reading) return;
    if (files.length !== 1) return setError("Выберите один файл.");
    const source = files[0];
    if (source.size > 100 * 1024 ** 2) return setError("Размер файла превышает 100 МБ.");
    setError("");
    setReading(true);
    try {
      const bytes = await source.arrayBuffer();
      const digest = toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
      select({ name: source.name, size: source.size, digest });
    } catch {
      setError("Не удалось вычислить хеш. Откройте приложение на localhost или через HTTPS.");
    } finally {
      setReading(false);
    }
  }

  return (
    <section className="panel">
      <h2>
        <span>01</span>Документ
      </h2>
      {file ? (
        <>
          <div className="file">
            <div className="tile">
              <FileText />
            </div>
            <div>
              <strong>{file.name}</strong>
              <small>
                {file.size.toLocaleString("ru-RU", { style: "unit", unit: "byte", unitDisplay: "long" })}
              </small>
            </div>
            <button aria-label="Убрать файл" disabled={busy} onClick={() => select()}>
              <X size={19} />
            </button>
          </div>
          <div className="label">Хеш SHA-256</div>
          <CopyValue value={file.digest} />
        </>
      ) : (
        <>
          <input
            ref={input}
            type="file"
            hidden
            onChange={(e) => {
              void read(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            className={"drop" + (dragging ? " active" : "")}
            disabled={reading}
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void read(e.dataTransfer.files);
            }}
          >
            <span className="tile">
              <Upload />
            </span>
            <strong>{reading ? "Вычисляем SHA-256…" : "Выберите файл"}</strong>
            <small>или перетащите его сюда · до 100 МБ</small>
          </button>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="privacy">
        <LockKeyhole size={16} />
        Файл остаётся на вашем устройстве
      </div>
    </section>
  );
}
