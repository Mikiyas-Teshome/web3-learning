"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { DemoFrame, Field, inputCls } from "./frame";

const PRESETS = [
  { label: "ETH transfer", gas: 21000 },
  { label: "ERC-20 transfer", gas: 51000 },
  { label: "NFT mint", gas: 95000 },
  { label: "DEX swap", gas: 150000 },
  { label: "Deploy contract", gas: 1200000 },
];

export function GasDemo() {
  const [gas, setGas] = useState(21000);
  const [base, setBase] = useState(12);
  const [tip, setTip] = useState(1.5);
  const [price, setPrice] = useState(3200);
  const feeGwei = gas * (base + tip);
  const eth = feeGwei / 1e9;
  const usd = eth * price;
  const burned = (gas * base) / 1e9;
  const toValidator = (gas * tip) / 1e9;
  const burnPct = (base / (base + tip)) * 100;
  return (
    <DemoFrame title="EIP-1559 fee calculator" hint="fee = gasUsed × (baseFee + priorityFee)">
      <div className="mb-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setGas(p.gas)}
            className={cn(
              "rounded-full border px-3 py-1 text-sm transition",
              gas === p.gas ? "border-ink bg-ink text-bg" : "border-line text-ink-2 hover:border-line-strong",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="gas used">
          <input type="number" className={inputCls} value={gas} onChange={(e) => setGas(Number(e.target.value) || 0)} />
        </Field>
        <Field label="base fee (gwei)">
          <input type="number" step="0.1" className={inputCls} value={base} onChange={(e) => setBase(Number(e.target.value) || 0)} />
        </Field>
        <Field label="tip (gwei)">
          <input type="number" step="0.1" className={inputCls} value={tip} onChange={(e) => setTip(Number(e.target.value) || 0)} />
        </Field>
        <Field label="ETH price ($)">
          <input type="number" className={inputCls} value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} />
        </Field>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat label="You pay" value={`$${usd.toFixed(usd < 1 ? 4 : 2)}`} sub={`${eth.toFixed(8)} ETH`} />
        <Stat label="Burned (base fee)" value={`${burned.toFixed(8)}`} sub="ETH removed from supply" />
        <Stat label="Validator tip" value={`${toValidator.toFixed(8)}`} sub="ETH to block proposer" />
      </div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-raised">
        <div className="h-full bg-flame transition-all" style={{ width: `${burnPct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[11px] text-muted">
        <span>burned {burnPct.toFixed(0)}%</span>
        <span>tip {(100 - burnPct).toFixed(0)}%</span>
      </div>
    </DemoFrame>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-line bg-bg p-4">
      <div className="font-mono text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-1 font-display text-3xl tabular-nums">{value}</div>
      <div className="font-mono text-xs text-muted">{sub}</div>
    </div>
  );
}
