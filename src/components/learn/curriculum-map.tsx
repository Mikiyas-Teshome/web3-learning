"use client";

import Link from "next/link";
import { Check, Clock } from "lucide-react";
import type { ModuleMeta } from "@/content/curriculum";
import type { Phase } from "@/content/types";
import { useSnapshot } from "@/components/ui/use-hydrated-progress";
import { moduleProgress } from "@/lib/progress";
import { Bar } from "@/components/ui/bar";
import { cn } from "@/lib/cn";

export function CurriculumMap({ metas, phases }: { metas: ModuleMeta[]; phases: Phase[] }) {
  const s = useSnapshot();
  return (
    <div className="mt-12 space-y-14">
      {phases.map((ph, pi) => (
        <section key={ph.id}>
          <div className="mb-5 border-b border-line pb-3">
            <span className="font-mono text-xs text-accent">PHASE {pi + 1}</span>
            <h2 className="font-display text-3xl">{ph.title}</h2>
            <p className="text-muted">{ph.blurb}</p>
          </div>
          <ol className="relative space-y-4 before:absolute before:bottom-4 before:left-[19px] before:top-4 before:w-px before:bg-line">
            {metas
              .filter((m) => m.phase === ph.id)
              .map((m) => {
                const p = moduleProgress(m, s);
                return (
                  <li key={m.slug} className="relative flex gap-5">
                    <span
                      className={cn(
                        "relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-2 bg-bg font-mono text-sm",
                        p.complete ? "border-ok bg-ok text-bg" : p.started ? "border-accent text-accent" : "border-line text-muted",
                      )}
                    >
                      {p.complete ? <Check className="size-4" /> : m.number}
                    </span>
                    <Link href={`/learn/${m.slug}`} className="group flex-1 rounded-2xl border border-line bg-surface p-5 transition hover:border-line-strong hover:shadow-card">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl leading-tight group-hover:text-accent">{m.title}</h3>
                        <span className="flex items-center gap-1 font-mono text-xs text-muted">
                          <Clock className="size-3" /> {m.hours}
                        </span>
                      </div>
                      <p className="mt-1 text-ink-2">{m.tagline}</p>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {m.lessons.map((l) => (
                          <span
                            key={l.slug}
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 text-xs",
                              s.lessons[`${m.slug}/${l.slug}`] ? "border-ok/40 bg-ok-soft text-ok" : "border-line text-muted",
                            )}
                          >
                            {l.title}
                          </span>
                        ))}
                        <span className="rounded-full border border-dashed border-line px-2.5 py-0.5 text-xs text-muted">Lab · {m.steps} steps</span>
                        <span className="rounded-full border border-dashed border-line px-2.5 py-0.5 text-xs text-muted">Exam · {m.questions} Q</span>
                      </div>
                      {s.hydrated && p.started && <Bar value={p.pct} tone={p.complete ? "ok" : "accent"} className="mt-4" />}
                    </Link>
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </div>
  );
}
