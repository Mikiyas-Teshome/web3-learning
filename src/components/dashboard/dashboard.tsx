"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Check, Flame, FlaskConical, GraduationCap, Target, Trophy } from "lucide-react";
import type { ModuleMeta } from "@/content/curriculum";
import type { Phase } from "@/content/types";
import { useSnapshot } from "@/components/ui/use-hydrated-progress";
import { Ring } from "@/components/ui/ring";
import { Bar } from "@/components/ui/bar";
import { computeStreak, dayKey } from "@/lib/dates";
import { levelFor, rankFor } from "@/lib/xp";
import { moduleProgress, nextAction } from "@/lib/progress";
import { cn } from "@/lib/cn";
import { Heatmap } from "./heatmap";

export function Dashboard({ metas, phases }: { metas: ModuleMeta[]; phases: Phase[] }) {
  const s = useSnapshot();
  const streak = computeStreak(s.activity);
  const lvl = levelFor(s.xp);
  const today = s.activity[dayKey()] ?? 0;
  const progress = metas.map((m) => ({ m, p: moduleProgress(m, s) }));
  const overall = progress.reduce((a, x) => a + x.p.pct, 0) / metas.length;
  const taken = Object.values(s.exams);
  const avgExam = taken.length ? taken.reduce((a, e) => a + e.best / e.total, 0) / taken.length : 0;
  const next = nextAction(metas, s);
  const fresh = s.hydrated && s.xp === 0;
  const ready = s.hydrated;

  return (
    <main className="mx-auto max-w-7xl px-5 pb-10 sm:px-8">
      <section className="relative -mx-5 overflow-hidden px-5 pb-10 pt-12 sm:-mx-8 sm:px-8">
        <div className="glow pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]" />
        <div className="grain pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div className="rise">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-muted backdrop-blur">
              <span className="size-1.5 rounded-full bg-ok" /> Full-stack → Web3 full-stack
            </p>
            <h1 className="font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">
              {fresh || !ready ? (
                <>
                  Learn Web3 <em className="text-accent">by building</em> it.
                </>
              ) : (
                <>
                  Keep the chain <em className="text-accent">growing.</em>
                </>
              )}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-2">
              12 modules, {metas.reduce((n, m) => n + m.lessons.length, 0)} lessons, {metas.reduce((n, m) => n + m.steps, 0)} hands-on lab steps and{" "}
              {metas.reduce((n, m) => n + m.questions, 0)} exam questions. Written for a developer who already ships React, Node and SQL and wants to ship contracts, dApps and indexers next.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={next?.href ?? "/learn"}
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink pl-5 pr-4 font-medium text-bg transition hover:opacity-90"
              >
                {fresh || !ready ? "Start module 1" : "Continue learning"}
                <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link href="/learn" className="inline-flex h-12 items-center rounded-full border border-line-strong px-5 font-medium text-ink transition hover:bg-raised">
                See the curriculum
              </Link>
            </div>
          </div>

          <div className="rise rounded-2xl border border-line bg-surface/80 p-5 shadow-card backdrop-blur [animation-delay:80ms]">
            <div className="flex items-center gap-4">
              <Ring value={ready ? lvl.pct : 0} size={64} stroke={5}>
                <span className="font-display text-2xl">{ready ? lvl.level : "–"}</span>
              </Ring>
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[11px] uppercase tracking-wider text-muted">Level {ready ? lvl.level : ""}</div>
                <div className="font-display text-2xl leading-tight">{ready ? rankFor(lvl.level) : "…"}</div>
                <div className="mt-1 font-mono text-xs text-muted">
                  {s.xp} / {lvl.ceil} XP
                </div>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Tile icon={<Flame className={cn("size-4", streak.activeToday ? "text-flame" : "text-muted")} />} label="Day streak" value={ready ? String(streak.current) : "–"} sub={`best ${streak.longest}`} />
              <Tile icon={<Target className="size-4 text-accent" />} label="Today" value={ready ? `${today}` : "–"} sub={`of ${s.dailyGoal} XP goal`} bar={today / s.dailyGoal} />
              <Tile icon={<GraduationCap className="size-4 text-ok" />} label="Course" value={ready ? `${Math.round(overall * 100)}%` : "–"} sub={`${progress.filter((x) => x.p.complete).length} of ${metas.length} modules`} />
              <Tile icon={<Trophy className="size-4 text-warn" />} label="Exam avg" value={ready && taken.length ? `${Math.round(avgExam * 100)}%` : "–"} sub={`${taken.length} exams taken`} />
            </div>
          </div>
        </div>
      </section>

      {ready && next && (
        <Link
          href={next.href}
          className="rise group mb-10 flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:border-line-strong sm:p-5"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            {next.kind === "Lesson" ? <BookOpen className="size-5" /> : next.kind === "Lab" ? <FlaskConical className="size-5" /> : <GraduationCap className="size-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Up next · Module {next.module.number} · {next.kind}
            </div>
            <div className="truncate text-lg font-medium">{next.label}</div>
          </div>
          <span className="hidden text-sm text-muted sm:block">{next.module.title}</span>
          <ArrowRight className="size-5 text-muted transition group-hover:translate-x-1 group-hover:text-ink" />
        </Link>
      )}

      <section className="mb-14 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-3xl">Activity</h2>
            <span className="text-sm text-muted">Hit {s.dailyGoal} XP a day to keep the flame lit</span>
          </div>
          {ready ? <Heatmap activity={s.activity} goal={s.dailyGoal} weeks={40} /> : <div className="h-28 animate-pulse rounded-lg bg-raised" />}
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="font-display text-3xl">How XP works</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[
              ["Finish a lesson", "+25"],
              ["Complete a lab step", "+10"],
              ["Each new correct exam answer", "+5"],
              ["Pass an exam (≥70%)", "+40"],
              ["Rehearse an interview answer", "+5"],
            ].map(([a, b]) => (
              <li key={a} className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0">
                <span className="text-ink-2">{a}</span>
                <span className="font-mono text-ok">{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-4xl tracking-tight sm:text-5xl">Your chain</h2>
          <span className="font-mono text-xs text-muted">each module is a block · finish it to mine it</span>
        </div>
        <div className="space-y-10">
          {phases.map((ph, pi) => (
            <div key={ph.id}>
              <div className="mb-3 flex items-baseline gap-3">
                <span className="font-mono text-xs text-muted">0{pi + 1}</span>
                <h3 className="text-lg font-semibold">{ph.title}</h3>
                <span className="hidden text-sm text-muted md:block">{ph.blurb}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {progress
                  .filter((x) => x.m.phase === ph.id)
                  .map(({ m, p }) => (
                    <Link
                      key={m.slug}
                      href={`/learn/${m.slug}`}
                      className={cn(
                        "group relative overflow-hidden rounded-2xl border bg-surface p-5 transition hover:-translate-y-0.5 hover:shadow-card",
                        p.complete ? "border-ok/50" : "border-line hover:border-line-strong",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-mono text-xs text-muted">BLOCK #{String(m.number).padStart(2, "0")}</span>
                        <Ring value={ready ? p.pct : 0} size={36} stroke={3} tone={p.complete ? "ok" : "accent"}>
                          {p.complete ? <Check className="size-4 text-ok" /> : <span className="font-mono text-[10px] text-muted">{ready ? Math.round(p.pct * 100) : 0}</span>}
                        </Ring>
                      </div>
                      <div className="mt-3 font-display text-2xl leading-tight">{m.title}</div>
                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-muted">
                        <span>
                          {p.lessonsDone}/{m.lessons.length} lessons
                        </span>
                        <span>
                          {p.stepsDone}/{m.steps} lab
                        </span>
                        <span className={cn(p.examPassed && "text-ok")}>exam {p.examTaken ? `${Math.round(p.examPct * 100)}%` : "—"}</span>
                      </div>
                    </Link>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

function Tile({ icon, label, value, sub, bar }: { icon: React.ReactNode; label: string; value: string; sub: string; bar?: number }) {
  return (
    <div className="rounded-xl border border-line bg-bg p-3">
      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
        {icon}
        {label}
      </div>
      <div className="mt-1 font-display text-3xl tabular-nums leading-none">{value}</div>
      <div className="mt-1 text-xs text-muted">{sub}</div>
      {bar !== undefined && <Bar value={bar} tone="flame" className="mt-2" />}
    </div>
  );
}
