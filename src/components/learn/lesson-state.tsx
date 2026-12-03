"use client";

import { Check } from "lucide-react";
import { useProgress } from "@/lib/store";
import { cn } from "@/lib/cn";

export function LessonState({ id, n }: { id: string; n: number }) {
  const done = useProgress((s) => Boolean(s.lessons[id]));
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full border font-mono text-xs",
        done ? "border-ok bg-ok text-bg" : "border-line-strong text-muted",
      )}
    >
      {done ? <Check className="size-4" strokeWidth={3} /> : n}
    </span>
  );
}
