"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Field, inputCls } from "./frame";

const UNITS = { wei: 0, gwei: 9, ether: 18 } as const;
type Unit = keyof typeof UNITS;

function parse(value: string, decimals: number): bigint | null {
  if (!/^\d*\.?\d*$/.test(value) || value === "" || value === ".") return null;
  const [whole = "0", frac = ""] = value.split(".");
  if (frac.length > decimals) return null;
  return BigInt(whole || "0") * 10n ** BigInt(decimals) + BigInt((frac + "0".repeat(decimals)).slice(0, decimals) || "0");
}

function format(wei: bigint, decimals: number) {
  const base = 10n ** BigInt(decimals);
  const whole = wei / base;
  const frac = (wei % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole.toString();
}

export function UnitsDemo() {
  const [value, setValue] = useState("0.05");
  const [unit, setUnit] = useState<Unit>("ether");
  const wei = useMemo(() => parse(value, UNITS[unit]), [value, unit]);
  return (
    <DemoFrame title="Units converter" hint="Contracts only ever see integers in wei. Decimals are a UI concern.">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Field label="amount">
          <input className={inputCls} value={value} onChange={(e) => setValue(e.target.value.trim())} />
        </Field>
        <Field label="unit">
          <select className={inputCls} value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
            {Object.keys(UNITS).map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="mt-4 grid gap-2">
        {(Object.keys(UNITS) as Unit[]).map((u) => (
          <div key={u} className="flex items-center justify-between gap-4 rounded-lg border border-line bg-bg px-4 py-2.5">
            <span className="font-mono text-xs uppercase tracking-wider text-muted">{u}</span>
            <span className="truncate font-mono text-sm text-ink">{wei === null ? "invalid" : format(wei, UNITS[u])}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 font-mono text-xs text-muted">
        viem: parseUnits("{value || "0"}", {UNITS[unit]}) → {wei === null ? "throws" : `${wei.toString()}n`}
      </p>
    </DemoFrame>
  );
}
