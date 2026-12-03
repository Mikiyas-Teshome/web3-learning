"use client";

import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import { DemoFrame, btnCls, ghostCls } from "./frame";

type Mode = "vulnerable" | "cei" | "guard";

type Line = { depth: number; text: string; tone: "call" | "send" | "bad" | "ok" | "info" };

function simulate(mode: Mode) {
  let vault = 11;
  let attackerBal = 1;
  let stolen = 0;
  const lines: Line[] = [];
  let locked = false;
  const withdraw = (depth: number): boolean => {
    lines.push({ depth, text: `Vault.withdraw()  balances[attacker] = ${attackerBal}`, tone: "call" });
    if (mode === "guard" && locked) {
      lines.push({ depth, text: "revert ReentrancyGuardReentrantCall()", tone: "bad" });
      return false;
    }
    if (attackerBal === 0) {
      lines.push({ depth, text: "revert NothingToWithdraw()", tone: "bad" });
      return false;
    }
    locked = true;
    const amount = attackerBal;
    if (mode !== "vulnerable") {
      attackerBal = 0;
      lines.push({ depth, text: "effects: balances[attacker] = 0", tone: "ok" });
    }
    if (vault < amount) {
      lines.push({ depth, text: "vault empty, call fails", tone: "info" });
      locked = false;
      return false;
    }
    vault -= amount;
    stolen += amount;
    lines.push({ depth, text: `interaction: send ${amount} ETH → Attacker  (vault ${vault})`, tone: "send" });
    lines.push({ depth: depth + 1, text: "Attacker.receive() → call Vault.withdraw() again", tone: "info" });
    if (depth < 12 && vault > 0) {
      const ok = withdraw(depth + 1);
      if (!ok && mode !== "vulnerable") lines.push({ depth: depth + 1, text: "attacker swallows the revert, gets only its own 1 ETH", tone: "ok" });
    }
    if (mode === "vulnerable") {
      attackerBal = 0;
      lines.push({ depth, text: "effects (too late): balances[attacker] = 0", tone: "bad" });
    }
    locked = false;
    return true;
  };
  withdraw(0);
  return { lines, vault, stolen };
}

const MODES: { id: Mode; label: string }[] = [
  { id: "vulnerable", label: "Interaction before effect" },
  { id: "cei", label: "Checks-Effects-Interactions" },
  { id: "guard", label: "nonReentrant guard" },
];

export function ReentrancyDemo() {
  const [mode, setMode] = useState<Mode>("vulnerable");
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const result = simulate(mode);
  const run = () => {
    setShown(0);
    setRunning(true);
    let i = 0;
    const tick = () => {
      i++;
      setShown(i);
      if (i < result.lines.length) setTimeout(tick, 220);
      else setRunning(false);
    };
    setTimeout(tick, 150);
  };
  const done = shown >= result.lines.length;
  return (
    <DemoFrame title="Drain a vault with reentrancy" hint="Vault holds 10 ETH of other users + 1 ETH from the attacker.">
      <div className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setMode(m.id);
              setShown(0);
            }}
            className={cn("rounded-full border px-3 py-1 text-sm", mode === m.id ? "border-ink bg-ink text-bg" : "border-line text-ink-2")}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" className={btnCls} onClick={run} disabled={running}>
          <Play className="size-4" /> Run attack
        </button>
        <button type="button" className={ghostCls} onClick={() => setShown(0)} disabled={running}>
          <RotateCcw className="size-4" /> Reset
        </button>
      </div>
      <ol className="mt-4 max-h-80 space-y-1 overflow-auto rounded-xl border border-line bg-bg p-3 font-mono text-xs">
        {shown === 0 && <li className="text-muted">Press Run attack to trace the call stack.</li>}
        {result.lines.slice(0, shown).map((l, i) => (
          <li
            key={i}
            style={{ paddingLeft: `${l.depth * 14}px` }}
            className={cn(
              "rise",
              l.tone === "bad" && "text-bad",
              l.tone === "ok" && "text-ok",
              l.tone === "send" && "text-warn",
              l.tone === "call" && "text-ink",
              l.tone === "info" && "text-muted",
            )}
          >
            {l.text}
          </li>
        ))}
      </ol>
      {done && shown > 0 && (
        <div className={cn("pop mt-4 rounded-xl p-4 text-sm font-medium", result.stolen > 1 ? "bg-bad-soft text-bad" : "bg-ok-soft text-ok")}>
          Attacker received {result.stolen} ETH for a 1 ETH deposit. Vault left with {result.vault} ETH.
        </div>
      )}
    </DemoFrame>
  );
}
