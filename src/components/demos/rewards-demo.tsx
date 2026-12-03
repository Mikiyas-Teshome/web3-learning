"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { DemoFrame, ghostCls } from "./frame";

const RATE = 10;
type User = { stake: number; paid: number; rewards: number };
type S = { t: number; lastUpdate: number; rpt: number; total: number; users: Record<string, User>; log: string[] };

const NAMES = ["alice", "bob"] as const;

const start: S = {
  t: 0,
  lastUpdate: 0,
  rpt: 0,
  total: 0,
  users: { alice: { stake: 0, paid: 0, rewards: 0 }, bob: { stake: 0, paid: 0, rewards: 0 } },
  log: ["rewardRate = 10 tokens / second, shared by all stakers"],
};

function rptNow(s: S) {
  return s.total === 0 ? s.rpt : s.rpt + ((s.t - s.lastUpdate) * RATE) / s.total;
}

function earned(s: S, name: string) {
  const u = s.users[name]!;
  return u.rewards + u.stake * (rptNow(s) - u.paid);
}

function update(s: S, name: string): S {
  const rpt = rptNow(s);
  const u = s.users[name]!;
  return { ...s, rpt, lastUpdate: s.t, users: { ...s.users, [name]: { ...u, rewards: earned(s, name), paid: rpt } } };
}

export function RewardsDemo() {
  const [s, setS] = useState<S>(start);
  const act = (name: string, delta: number) =>
    setS((prev) => {
      const u = prev.users[name]!;
      if (delta < 0 && u.stake < -delta) return prev;
      const next = update(prev, name);
      const nu = next.users[name]!;
      return {
        ...next,
        total: next.total + delta,
        users: { ...next.users, [name]: { ...nu, stake: nu.stake + delta } },
        log: [`t=${prev.t}s ${name} ${delta > 0 ? "stakes" : "unstakes"} ${Math.abs(delta)} → rewardPerToken = ${next.rpt.toFixed(4)}`, ...prev.log],
      };
    });
  const wait = () => setS((prev) => ({ ...prev, t: prev.t + 10, log: [`t=${prev.t + 10}s ⏱ 10 seconds pass (${RATE * 10} tokens emitted)`, ...prev.log] }));
  return (
    <DemoFrame title="Reward-per-token accumulator" hint="O(1) fair rewards: no loop over stakers, ever.">
      <div className="grid gap-3 sm:grid-cols-3">
        <Box label="time" value={`${s.t}s`} />
        <Box label="totalStaked" value={String(s.total)} />
        <Box label="rewardPerToken" value={rptNow(s).toFixed(4)} />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {NAMES.map((n) => {
          const u = s.users[n]!;
          return (
            <div key={n} className="rounded-xl border border-line bg-bg p-4">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-2xl capitalize">{n}</span>
                <span className="font-mono text-xs text-muted">stake {u.stake}</span>
              </div>
              <div className="mt-2 font-mono text-xs text-muted">userRewardPerTokenPaid {u.paid.toFixed(4)}</div>
              <div className="mt-1 font-mono text-sm text-ok">earned {earned(s, n).toFixed(2)}</div>
              <div className="mt-3 flex gap-2">
                <button type="button" className={cn(ghostCls, "h-8 px-3 text-xs")} onClick={() => act(n, 100)}>
                  +100
                </button>
                <button type="button" className={cn(ghostCls, "h-8 px-3 text-xs")} disabled={u.stake < 100} onClick={() => act(n, -100)}>
                  −100
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" className={cn(ghostCls, "h-9")} onClick={wait}>
          ⏱ Advance 10s
        </button>
        <button type="button" className={cn(ghostCls, "h-9")} onClick={() => setS(start)}>
          Reset
        </button>
      </div>
      <ol className="mt-3 max-h-40 space-y-1 overflow-auto rounded-xl bg-raised p-3 font-mono text-xs text-muted">
        {s.log.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-muted">
        <code className="inline-code">earned = stake × (rewardPerToken − userRewardPerTokenPaid) + rewards</code>. Try: Alice +100, advance, Bob +100 ×3, advance. Alice earns 100 then 25.
      </p>
    </DemoFrame>
  );
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-bg p-3">
      <div className="font-mono text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <div className="font-display text-2xl tabular-nums">{value}</div>
    </div>
  );
}
