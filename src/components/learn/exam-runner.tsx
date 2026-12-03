"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, RotateCcw, Sparkles, Trophy, X, Zap } from "lucide-react";
import type { Question } from "@/content/types";
import { useProgress } from "@/lib/store";
import { PASS_MARK } from "@/lib/xp";
import { formatRelative } from "@/lib/dates";
import { RichText } from "@/components/content/rich-text";
import { Ring } from "@/components/ui/ring";
import { cn } from "@/lib/cn";

type Q = Question & { source?: string };
type Mode = "exam" | "practice";
type Phase = "intro" | "run" | "done";

function shuffle<T>(arr: T[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function ExamRunner({
  examId,
  title,
  questions,
  sample,
  nextHref,
}: {
  examId: string;
  title: string;
  questions: Q[];
  sample?: number;
  nextHref?: string;
}) {
  const record = useProgress((s) => s.exams[examId]);
  const hydrated = useProgress((s) => s.hydrated);
  const save = useProgress((s) => s.recordExam);
  const [phase, setPhase] = useState<Phase>("intro");
  const [mode, setMode] = useState<Mode>("exam");
  const [set, setSet] = useState<Q[]>(questions);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState<{ score: number; xp: number; passed: boolean; best: boolean } | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const size = sample ? Math.min(sample, questions.length) : questions.length;

  const start = () => {
    const picked = shuffle(questions).slice(0, size);
    setSet(picked);
    setAnswers(picked.map(() => null));
    setIdx(0);
    setRevealed(false);
    setResult(null);
    setStartedAt(Date.now());
    setPhase("run");
  };

  const current = set[idx];
  const chosen = answers[idx] ?? null;

  const choose = useCallback(
    (i: number) => {
      if (phase !== "run" || !current) return;
      if (mode === "practice" && revealed) return;
      setAnswers((a) => a.map((v, k) => (k === idx ? i : v)));
      if (mode === "practice") setRevealed(true);
    },
    [phase, current, mode, revealed, idx],
  );

  const finish = useCallback(() => {
    const score = set.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
    const r = save(examId, score, set.length);
    setElapsed(Date.now() - startedAt);
    setResult({ score, ...r });
    setPhase("done");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [set, answers, save, examId, startedAt]);

  const advance = useCallback(() => {
    if (chosen === null) return;
    if (idx + 1 >= set.length) finish();
    else {
      setIdx(idx + 1);
      setRevealed(false);
    }
  }, [chosen, idx, set.length, finish]);

  useEffect(() => {
    if (phase !== "run") return;
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
      const k = e.key.toLowerCase();
      if (k in map && current && map[k]! < current.options.length) choose(map[k]!);
      if (e.key === "Enter") advance();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, current, choose, advance]);

  const bestPct = record ? record.best / record.total : 0;
  const history = useMemo(() => (record?.attempts ?? []).slice(-8), [record]);

  if (phase === "intro") {
    return (
      <div className="rise">
        <div className="font-mono text-[11px] uppercase tracking-wider text-muted">Exam</div>
        <h1 className="mt-3 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">{title}</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-[1fr_auto]">
          <div className="rounded-2xl border border-line bg-surface p-6">
            <ul className="space-y-3 text-ink-2">
              <li className="flex items-center gap-3">
                <Sparkles className="size-4 text-accent" /> {size} questions{sample ? `, drawn at random from ${questions.length}` : ", shuffled every attempt"}
              </li>
              <li className="flex items-center gap-3">
                <Trophy className="size-4 text-warn" /> Pass mark {Math.round(PASS_MARK * 100)}%. Your best score counts.
              </li>
              <li className="flex items-center gap-3">
                <Zap className="size-4 text-ok" /> +5 XP per correct answer above your best, +40 XP the first time you pass
              </li>
              <li className="flex items-center gap-3">
                <kbd className="rounded border border-line bg-raised px-1.5 font-mono text-[11px]">1–4</kbd> to answer,
                <kbd className="rounded border border-line bg-raised px-1.5 font-mono text-[11px]">Enter</kbd> for next
              </li>
            </ul>
            <div className="mt-6 inline-flex rounded-full border border-line p-1">
              {(["exam", "practice"] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={cn("rounded-full px-4 py-1.5 text-sm transition", mode === m ? "bg-ink text-bg" : "text-muted hover:text-ink")}
                >
                  {m === "exam" ? "Exam mode" : "Practice: instant feedback"}
                </button>
              ))}
            </div>
            <div className="mt-6">
              <button type="button" onClick={start} className="group inline-flex h-12 items-center gap-2 rounded-full bg-accent pl-6 pr-5 font-medium text-accent-ink">
                {record ? "Retake exam" : "Start exam"} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
          <div className="flex min-w-56 flex-col items-center justify-center rounded-2xl border border-line bg-surface p-6">
            <Ring value={hydrated ? bestPct : 0} size={112} stroke={8} tone={bestPct >= PASS_MARK ? "ok" : "accent"}>
              <div className="text-center">
                <div className="font-display text-3xl">{record ? `${Math.round(bestPct * 100)}%` : "—"}</div>
                <div className="font-mono text-[10px] uppercase text-muted">best</div>
              </div>
            </Ring>
            <div className="mt-4 text-sm text-muted">{record ? `${record.attempts.length} attempt${record.attempts.length === 1 ? "" : "s"}` : "Not attempted yet"}</div>
            {history.length > 1 && (
              <div className="mt-4 flex h-12 items-end gap-1">
                {history.map((a, i) => (
                  <div
                    key={i}
                    title={`${a.score}/${a.total} · ${formatRelative(a.at)}`}
                    className={cn("w-3 rounded-sm", a.score / a.total >= PASS_MARK ? "bg-ok" : "bg-line-strong")}
                    style={{ height: `${Math.max(8, (a.score / a.total) * 100)}%` }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (phase === "done" && result) {
    const pct = result.score / set.length;
    return (
      <div className="rise">
        <div className={cn("relative overflow-hidden rounded-3xl border p-8 text-center sm:p-12", result.passed ? "border-ok/40 bg-ok-soft" : "border-line bg-surface")}>
          <Ring value={pct} size={140} stroke={10} tone={result.passed ? "ok" : "accent"} className="mx-auto">
            <div>
              <div className="font-display text-5xl">{Math.round(pct * 100)}%</div>
              <div className="font-mono text-xs text-muted">
                {result.score}/{set.length}
              </div>
            </div>
          </Ring>
          <h2 className="mt-6 font-display text-4xl">{result.passed ? "Passed. Block mined." : "Not yet. Review and retake."}</h2>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 font-mono">
              <Zap className="size-3.5 text-ok" /> +{result.xp} XP
            </span>
            {result.best && <span className="pop rounded-full bg-warn-soft px-3 py-1 font-mono text-warn">new best</span>}
            <span className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 font-mono text-muted">
              <Clock className="size-3.5" /> {Math.round(elapsed / 1000)}s
            </span>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={start} className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-5 text-sm font-medium">
              <RotateCcw className="size-4" /> Retake
            </button>
            {nextHref && result.passed && (
              <Link href={nextHref} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-bg">
                Next module <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        </div>
        <h3 className="mb-4 mt-12 font-display text-3xl">Review</h3>
        <ol className="space-y-4">
          {set.map((q, i) => {
            const ok = answers[i] === q.answer;
            return (
              <li key={i} className={cn("rounded-2xl border bg-surface p-5", ok ? "border-ok/30" : "border-bad/30")}>
                <div className="flex gap-3">
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full", ok ? "bg-ok text-bg" : "bg-bad text-bg")}>
                    {ok ? <Check className="size-3.5" strokeWidth={3} /> : <X className="size-3.5" strokeWidth={3} />}
                  </span>
                  <div className="flex-1">
                    {q.source && <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-muted">{q.source}</div>}
                    <p className="font-medium">
                      <RichText text={q.q} />
                    </p>
                    {!ok && answers[i] !== null && (
                      <p className="mt-2 text-sm text-bad">
                        You chose: <RichText text={q.options[answers[i]!]!} />
                      </p>
                    )}
                    <p className="mt-1 text-sm text-ok">
                      Answer: <RichText text={q.options[q.answer]!} />
                    </p>
                    <p className="mt-2 border-l-2 border-accent pl-3 text-sm leading-relaxed text-ink-2">
                      <RichText text={q.why} />
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="rise mx-auto max-w-3xl">
      <div className="flex items-center justify-between font-mono text-xs text-muted">
        <span>
          Question {idx + 1} / {set.length}
        </span>
        <span>{mode === "exam" ? "Exam mode" : "Practice mode"}</span>
      </div>
      <div className="mt-3 flex gap-1">
        {set.map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              i < idx ? (mode === "practice" ? (answers[i] === set[i]!.answer ? "bg-ok" : "bg-bad") : "bg-accent") : i === idx ? "bg-ink" : "bg-line",
            )}
          />
        ))}
      </div>
      <div key={idx} className="rise mt-8">
        {current.source && <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-accent">{current.source}</div>}
        <h2 className="text-2xl font-medium leading-snug tracking-tight sm:text-3xl">
          <RichText text={current.q} />
        </h2>
        <div className="mt-6 grid gap-2.5">
          {current.options.map((o, i) => {
            const picked = chosen === i;
            const showRight = revealed && i === current.answer;
            const showWrong = revealed && picked && i !== current.answer;
            return (
              <button
                key={i}
                type="button"
                onClick={() => choose(i)}
                className={cn(
                  "flex items-center gap-4 rounded-xl border-2 p-4 text-left transition",
                  showRight
                    ? "border-ok bg-ok-soft"
                    : showWrong
                      ? "border-bad bg-bad-soft"
                      : picked
                        ? "border-accent bg-accent-soft"
                        : "border-line bg-surface hover:border-line-strong",
                )}
              >
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-lg border font-mono text-sm",
                    picked || showRight ? "border-transparent bg-ink text-bg" : "border-line text-muted",
                  )}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="text-[15px] leading-snug">
                  <RichText text={o} />
                </span>
              </button>
            );
          })}
        </div>
        {revealed && (
          <div className="rise mt-5 rounded-xl border-l-2 border-accent bg-surface p-4 text-[15px] leading-relaxed text-ink-2">
            <RichText text={current.why} />
          </div>
        )}
        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            disabled={idx === 0 || mode === "practice"}
            onClick={() => setIdx(idx - 1)}
            className="text-sm text-muted transition hover:text-ink disabled:invisible"
          >
            ← Previous
          </button>
          <button
            type="button"
            onClick={advance}
            disabled={chosen === null}
            className="group inline-flex h-11 items-center gap-2 rounded-full bg-ink pl-5 pr-4 text-sm font-medium text-bg disabled:opacity-30"
          >
            {idx + 1 === set.length ? "Finish & score" : "Next"} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
