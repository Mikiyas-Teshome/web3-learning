"use client";

import { useEffect, useState } from "react";
import { Hammer, Link2, Link2Off } from "lucide-react";
import { cn } from "@/lib/cn";
import { DemoFrame, btnCls } from "./frame";

type Blk = { data: string; nonce: number };

const DIFFICULTY = "000";

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

const SEED: Blk[] = [
  { data: "Genesis", nonce: 0 },
  { data: "Alice pays Bob 5", nonce: 0 },
  { data: "Bob pays Carol 2", nonce: 0 },
  { data: "Carol mints NFT #1", nonce: 0 },
];

async function mineOne(index: number, prev: string, data: string) {
  let nonce = 0;
  while (true) {
    const h = await sha256(`${index}${prev}${data}${nonce}`);
    if (h.startsWith(DIFFICULTY)) return { nonce, hash: h };
    nonce++;
  }
}

export function ChainDemo() {
  const [blocks, setBlocks] = useState<Blk[]>(SEED);
  const [hashes, setHashes] = useState<string[]>([]);
  const [mining, setMining] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const out: Blk[] = [];
      let prev = "0".repeat(64);
      for (let i = 0; i < SEED.length; i++) {
        const { nonce, hash } = await mineOne(i, prev, SEED[i]!.data);
        out.push({ data: SEED[i]!.data, nonce });
        prev = hash;
      }
      if (alive) {
        setBlocks(out);
        setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const out: string[] = [];
      let prev = "0".repeat(64);
      for (let i = 0; i < blocks.length; i++) {
        const h = await sha256(`${i}${prev}${blocks[i]!.data}${blocks[i]!.nonce}`);
        out.push(h);
        prev = h;
      }
      if (alive) setHashes(out);
    })();
    return () => {
      alive = false;
    };
  }, [blocks]);

  const prevOf = (i: number) => (i === 0 ? "0".repeat(64) : hashes[i - 1] ?? "");
  const validAt = (i: number) => {
    for (let k = 0; k <= i; k++) if (!(hashes[k] ?? "").startsWith(DIFFICULTY)) return false;
    return true;
  };

  const mine = async (i: number) => {
    setMining(i);
    const { nonce } = await mineOne(i, prevOf(i), blocks[i]!.data);
    setBlocks((b) => b.map((x, k) => (k === i ? { ...x, nonce } : x)));
    setMining(null);
  };

  return (
    <DemoFrame title="Break a blockchain, then repair it" hint="Edit any block's data. Every block after it turns invalid.">
      <div className="no-scrollbar -mx-5 flex snap-x gap-0 overflow-x-auto px-5 pb-1">
        {blocks.map((b, i) => {
          const ok = ready && validAt(i);
          const selfOk = (hashes[i] ?? "").startsWith(DIFFICULTY);
          return (
            <div key={i} className="flex shrink-0 snap-start items-center">
              {i > 0 && (
                <div className={cn("flex w-10 items-center justify-center", ok ? "text-ok" : "text-bad")}>
                  {ok ? <Link2 className="size-4" /> : <Link2Off className="size-4" />}
                </div>
              )}
              <div
                className={cn(
                  "w-64 rounded-xl border-2 bg-bg p-4 transition-colors",
                  !ready ? "border-line" : ok ? "border-ok/60" : "border-bad/70",
                )}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-display text-xl">Block {i}</span>
                  <span className={cn("rounded-full px-2 py-0.5 font-mono text-[10px] uppercase", ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
                    {!ready ? "mining…" : ok ? "valid" : "invalid"}
                  </span>
                </div>
                <label className="font-mono text-[10px] uppercase tracking-wider text-muted">data</label>
                <textarea
                  value={b.data}
                  onChange={(e) => setBlocks((bs) => bs.map((x, k) => (k === i ? { ...x, data: e.target.value } : x)))}
                  rows={2}
                  className="mt-1 w-full resize-none rounded-lg border border-line bg-surface px-2.5 py-2 text-sm text-ink outline-none focus:border-accent"
                />
                <div className="mt-2 font-mono text-[10px] uppercase tracking-wider text-muted">nonce</div>
                <div className="font-mono text-sm text-ink">{b.nonce}</div>
                <div className="mt-2 font-mono text-[10px] uppercase tracking-wider text-muted">prev</div>
                <div className="truncate rounded bg-raised px-2 py-1 font-mono text-[11px] text-muted">{prevOf(i).slice(0, 26)}…</div>
                <div className="mt-2 font-mono text-[10px] uppercase tracking-wider text-muted">hash</div>
                <div className={cn("truncate rounded px-2 py-1 font-mono text-[11px]", selfOk ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad")}>
                  {(hashes[i] ?? "").slice(0, 26)}…
                </div>
                <button type="button" disabled={!ready || mining !== null} onClick={() => mine(i)} className={cn(btnCls, "mt-3 h-9 w-full")}>
                  <Hammer className="size-3.5" />
                  {mining === i ? "Searching nonces…" : "Mine"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-muted">
        Mining means trying nonces until <code className="inline-code">sha256(index + prev + data + nonce)</code> starts with <code className="inline-code">{DIFFICULTY}</code>. That is proof of work. Ethereum uses proof of stake, but the hash-linking is the same idea.
      </p>
    </DemoFrame>
  );
}
