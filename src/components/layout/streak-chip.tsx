"use client";

import Link from "next/link";
import { Flame } from "lucide-react";
import { useProgress } from "@/lib/store";
import { computeStreak } from "@/lib/dates";
import { levelFor } from "@/lib/xp";
import { cn } from "@/lib/cn";

export function StreakChip() {
  const hydrated = useProgress((s) => s.hydrated);
  const activity = useProgress((s) => s.activity);
  const xp = useProgress((s) => s.xp);
  if (!hydrated) return <div className="h-9 w-32 animate-pulse rounded-full bg-raised" />;
  const { current, activeToday } = computeStreak(activity);
  const { level } = levelFor(xp);
  return (
    <Link
      href="/progress"
      className="hidden items-center gap-3 rounded-full border border-line bg-surface py-1 pl-2 pr-3 text-sm transition hover:border-line-strong sm:flex"
    >
      <span className={cn("flex items-center gap-1 font-semibold tabular-nums", activeToday ? "text-flame" : "text-muted")}>
        <Flame className={cn("size-4", activeToday && "fill-flame/30")} />
        {current}
      </span>
      <span className="h-4 w-px bg-line" />
      <span className="font-mono text-xs text-muted">
        LV <b className="text-ink">{level}</b> · {xp} XP
      </span>
    </Link>
  );
}
