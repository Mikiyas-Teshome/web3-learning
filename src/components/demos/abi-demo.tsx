"use client";

import { useMemo, useState } from "react";
import { keccak256 } from "@/lib/keccak";
import { DemoFrame, Field, inputCls } from "./frame";

const EXAMPLES = ["transfer(address,uint256)", "approve(address,uint256)", "balanceOf(address)", "withdraw()", "Transfer(address,address,uint256)"];

export function AbiDemo() {
  const [sig, setSig] = useState(EXAMPLES[0]!);
  const [to, setTo] = useState("0x000000000000000000000000000000000000dEaD");
  const [amount, setAmount] = useState("1000000000000000000");
  const clean = sig.replace(/\s+/g, "");
  const hash = useMemo(() => keccak256(clean), [clean]);
  const selector = hash.slice(0, 10);
  const isTransfer = clean === "transfer(address,uint256)";
  const addrWord = /^0x[0-9a-fA-F]{40}$/.test(to) ? to.slice(2).toLowerCase().padStart(64, "0") : null;
  let amtWord: string | null = null;
  try {
    amtWord = BigInt(amount).toString(16).padStart(64, "0");
  } catch {
    amtWord = null;
  }
  return (
    <DemoFrame title="Function selectors and calldata" hint="selector = first 4 bytes of keccak256(signature)">
      <div className="mb-3 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => (
          <button key={e} type="button" onClick={() => setSig(e)} className="rounded-full border border-line px-3 py-1 font-mono text-xs text-ink-2 hover:border-line-strong">
            {e.split("(")[0]}
          </button>
        ))}
      </div>
      <Field label="signature (no spaces, no param names)">
        <input className={inputCls} value={sig} onChange={(e) => setSig(e.target.value)} />
      </Field>
      <div className="mt-4 rounded-xl border border-line bg-bg p-4 font-mono text-xs">
        <div className="text-muted">keccak256</div>
        <div className="break-all text-ink">
          <span className="rounded bg-accent px-1 text-accent-ink">{hash.slice(2, 10)}</span>
          {hash.slice(10)}
        </div>
        <div className="mt-3 text-muted">{/^[A-Z]/.test(clean) ? "event topic0 = full hash" : "selector"}</div>
        <div className="text-lg text-accent">{/^[A-Z]/.test(clean) ? hash.slice(0, 18) + "…" : selector}</div>
      </div>
      {isTransfer && (
        <div className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="to">
              <input className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
            <Field label="amount (wei)">
              <input className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
          </div>
          <div className="break-all rounded-xl border border-line bg-bg p-4 font-mono text-xs leading-relaxed">
            <div className="mb-1 text-muted">tx.data</div>
            <span className="text-accent">{selector}</span>
            <span className="text-ok">{addrWord ?? "‹bad address›"}</span>
            <span className="text-warn">{amtWord ?? "‹bad amount›"}</span>
          </div>
        </div>
      )}
    </DemoFrame>
  );
}
