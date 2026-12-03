"use client";

import Link from "next/link";
import { useRef } from "react";
import { Download, Flame, Upload, Trash2 } from "lucide-react";
import type { ModuleMeta } from "@/content/curriculum";
import { useProgress } from "@/lib/store";
import { useSnapshot } from "@/components/ui/use-hydrated-progress";
import { computeStreak, dayKey, lastNDays } from "@/lib/dates";
import { PASS_MARK, levelFor, rankFor } from "@/lib/xp";
import { moduleProgress } from "@/lib/progress";
import { Ring } from "@/components/ui/ring";
import { Bar } from "@/components/ui/bar";
import { cn } from "@/lib/cn";
import { Heatmap } from "./heatmap";

const GOALS = [30, 60, 100, 150];

export function ProgressView({ metas }: { metas: ModuleMeta[] }) {
  const s = useSnapshot();
  const setGoal = useProgress((x) => x.setDailyGoal);
  const reset = useProgress((x) => x.reset);
  const importState = useProgress((x) => x.importState);
  const fileRef = useRef<HTMLInputElement>(null);
  const streak = computeStreak(s.activity);
  const lvl = levelFor(s.xp);
  const week = lastNDays(7).map((d) => ({ d, xp: s.activity[dayKey(d)] ?? 0 }));
  const weekMax = Math.max(s.dailyGoal, ...week.map((w) => w.xp));
  const activeDays = Object.values(s.activity).filter((v) => v > 0).length;
  const rows = metas.map((m) => ({ m, p: moduleProgress(m, s), exam: s.exams[m.slug] }));
  const final = s.exams.final;

  const exportData = () => {
    const raw = localStorage.getItem("web3-by-building");
    const state = raw ? (JSON.parse(raw) as { state: unknown }).state : {};
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `web3-progress-${dayKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const onImport = async (file: File) => {
    const ok = importState(await file.text());
    alert(ok ? "Progress imported." : "That file is not a valid progress export.");
  };

  if (!s.hydrated) return <main className="mx-auto h-96 max-w-7xl animate-pulse px-5 py-12 sm:px-8" />;

  return (
    <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
      <p className="font-mono text-xs uppercase tracking-wider text-muted">Progress</p>
      <h1 className="mt-2 font-display text-5xl tracking-tight sm:text-6xl">
        {rankFor(lvl.level)}, <em className="text-accent">level {lvl.level}</em>
      </h1>
      <div className="mt-3 flex max-w-md items-center gap-3">
        <Bar value={lvl.pct} className="h-2 flex-1" />
        <span className="font-mono text-xs text-muted">
          {s.xp}/{lvl.ceil} XP
        </span>
      </div>

      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center gap-4">
            <span className={cn("grid size-14 place-items-center rounded-2xl", streak.activeToday ? "bg-flame text-bg" : "bg-raised text-muted")}>
              <Flame className="size-7" />
            </span>
            <div>
              <div className="font-display text-5xl leading-none">{streak.current}</div>
              <div className="text-sm text-muted">day streak</div>
            </div>
          </div>
          <p className="mt-4 text-sm text-muted">{streak.activeToday ? "Today is in the bag." : streak.current > 0 ? "Earn any XP today to keep it alive." : "Earn XP today to start a streak."}</p>
        </Card>
        <Card>
          <Label>Longest streak</Label>
          <Big>{streak.longest}</Big>
          <p className="text-sm text-muted">{activeDays} active days total</p>
        </Card>
        <Card>
          <Label>Total XP</Label>
          <Big>{s.xp}</Big>
          <p className="text-sm text-muted">{Object.keys(s.lessons).length} lessons · {Object.keys(s.steps).length} lab steps</p>
        </Card>
        <Card>
          <Label>Final exam</Label>
          <Big>{final ? `${Math.round((final.best / final.total) * 100)}%` : "—"}</Big>
          <Link href="/final-exam" className="text-sm text-accent hover:underline">
            {final ? "Retake" : "Take it when ready"} →
          </Link>
        </Card>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-3xl">The last year</h2>
            <span className="text-sm text-muted">darker = more XP</span>
          </div>
          <Heatmap activity={s.activity} goal={s.dailyGoal} weeks={52} />
        </Card>
        <Card>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-3xl">This week</h2>
            <select value={s.dailyGoal} onChange={(e) => setGoal(Number(e.target.value))} className="rounded-lg border border-line bg-bg px-2 py-1 text-sm">
              {GOALS.map((g) => (
                <option key={g} value={g}>
                  {g} XP / day
                </option>
              ))}
            </select>
          </div>
          <div className="relative flex h-40 items-end gap-2">
            <div className="absolute inset-x-0 border-t border-dashed border-flame/60" style={{ bottom: `${(s.dailyGoal / weekMax) * 100}%` }} />
            {week.map(({ d, xp }) => (
              <div key={dayKey(d)} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="font-mono text-[10px] text-muted">{xp || ""}</span>
                <div className={cn("w-full rounded-md", xp >= s.dailyGoal ? "bg-ok" : xp > 0 ? "bg-ok/40" : "bg-raised")} style={{ height: `${Math.max(4, (xp / weekMax) * 100)}%` }} />
                <span className="font-mono text-[10px] text-muted">{d.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="mt-4">
        <Card>
          <h2 className="font-display text-3xl">Modules & exam scores</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line text-left font-mono text-[11px] uppercase tracking-wider text-muted">
                  <th className="pb-3 font-normal">Module</th>
                  <th className="pb-3 font-normal">Lessons</th>
                  <th className="pb-3 font-normal">Lab</th>
                  <th className="w-56 pb-3 font-normal">Best exam</th>
                  <th className="pb-3 text-right font-normal">Done</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ m, p, exam }) => (
                  <tr key={m.slug} className="border-b border-line last:border-0">
                    <td className="py-3 pr-4">
                      <Link href={`/learn/${m.slug}`} className="hover:text-accent">
                        <span className="mr-2 font-mono text-xs text-muted">{String(m.number).padStart(2, "0")}</span>
                        {m.title}
                      </Link>
                    </td>
                    <td className="py-3 font-mono text-xs">
                      {p.lessonsDone}/{m.lessons.length}
                    </td>
                    <td className="py-3 font-mono text-xs">
                      {p.stepsDone}/{m.steps}
                    </td>
                    <td className="py-3 pr-4">
                      {exam ? (
                        <div className="flex items-center gap-2">
                          <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-raised">
                            <div className={cn("h-full rounded-full", p.examPassed ? "bg-ok" : "bg-warn")} style={{ width: `${p.examPct * 100}%` }} />
                            <div className="absolute inset-y-0 w-px bg-ink/40" style={{ left: `${PASS_MARK * 100}%` }} />
                          </div>
                          <span className="w-16 text-right font-mono text-xs">
                            {exam.best}/{exam.total}
                          </span>
                        </div>
                      ) : (
                        <Link href={`/learn/${m.slug}/exam`} className="text-xs text-muted hover:text-accent">
                          not taken
                        </Link>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <Ring value={p.pct} size={28} stroke={3} tone={p.complete ? "ok" : "accent"} className="ml-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <section className="mt-4">
        <Card>
          <h2 className="font-display text-3xl">Your data</h2>
          <p className="mt-1 text-sm text-muted">Everything lives in this browser&apos;s localStorage. Export it to move devices or keep a backup.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={exportData} className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm hover:bg-raised">
              <Download className="size-4" /> Export JSON
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm hover:bg-raised">
              <Upload className="size-4" /> Import
            </button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
            <button
              type="button"
              onClick={() => confirm("Erase all progress, XP and streaks?") && reset()}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-bad/40 px-4 text-sm text-bad hover:bg-bad-soft"
            >
              <Trash2 className="size-4" /> Reset
            </button>
          </div>
        </Card>
      </section>
    </main>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">{children}</div>;
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-[11px] uppercase tracking-wider text-muted">{children}</div>;
}

function Big({ children }: { children: React.ReactNode }) {
  return <div className="my-1 font-display text-5xl leading-none">{children}</div>;
}
