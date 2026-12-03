"use client";

import { Check } from "lucide-react";
import { useProgress } from "@/lib/store";
import { Bar } from "@/components/ui/bar";
import { cn } from "@/lib/cn";

export function StepToggle({ id, n }: { id: string; n: number }) {
  const done = useProgress((s) => Boolean(s.steps[id]));
  const toggle = useProgress((s) => s.toggleStep);
  return (
    <button
      type="button"
      onClick={() => toggle(id)}
      aria-pressed={done}
      aria-label={done ? `Mark step ${n} as not done` : `Mark step ${n} as done`}
      title={done ? "Done. Click to undo" : "Mark step done (+10 XP)"}
      className={cn(
        "absolute left-0 top-0 grid size-10 place-items-center rounded-full border-2 font-mono text-sm transition",
        done ? "border-ok bg-ok text-bg" : "border-line-strong bg-bg text-muted hover:border-accent hover:text-accent",
      )}
    >
      {done ? <Check className="pop size-5" strokeWidth={3} /> : n}
    </button>
  );
}

export function LabProgress({ keys }: { keys: string[] }) {
  const steps = useProgress((s) => s.steps);
  const hydrated = useProgress((s) => s.hydrated);
  const done = keys.filter((k) => steps[k]).length;
  return (
    <div className="sticky top-16 z-20 -mx-2 mt-6 bg-bg/85 px-2 py-3 backdrop-blur">
      <div className="flex items-center gap-3">
        <Bar value={hydrated ? done / keys.length : 0} tone={done === keys.length ? "ok" : "accent"} className="h-2 flex-1" />
        <span className="font-mono text-xs text-muted">
          {hydrated ? done : 0}/{keys.length} steps
        </span>
      </div>
      <div className="mt-2 flex gap-1">
        {keys.map((k, i) => (
          <a
            key={k}
            href={`#step-${i + 1}`}
            className={cn("h-1 flex-1 rounded-full transition", steps[k] ? "bg-ok" : "bg-line hover:bg-line-strong")}
            aria-label={`Jump to step ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
