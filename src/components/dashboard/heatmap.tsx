"use client";

import { addDays, dayKey } from "@/lib/dates";
import { cn } from "@/lib/cn";

export function Heatmap({ activity, weeks = 20, goal }: { activity: Record<string, number>; weeks?: number; goal: number }) {
  const today = new Date();
  const end = addDays(today, 6 - today.getDay());
  const start = addDays(end, -(weeks * 7 - 1));
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const level = (xp: number) => (xp <= 0 ? 0 : xp < goal * 0.5 ? 1 : xp < goal ? 2 : xp < goal * 2 ? 3 : 4);
  const shades = ["bg-raised", "bg-ok/25", "bg-ok/50", "bg-ok/75", "bg-ok"];
  return (
    <div>
      <div className="no-scrollbar flex gap-[3px] overflow-x-auto">
        {cols.map((col, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {col.map((d) => {
              const k = dayKey(d);
              const xp = activity[k] ?? 0;
              const future = d > today;
              return (
                <div
                  key={k}
                  title={`${k}: ${xp} XP`}
                  className={cn("size-3 rounded-[3px]", future ? "bg-transparent" : shades[level(xp)], k === dayKey(today) && "ring-1 ring-ink/60")}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 font-mono text-[10px] text-muted">
        less
        {shades.map((s) => (
          <span key={s} className={cn("size-2.5 rounded-[2px]", s)} />
        ))}
        more
      </div>
    </div>
  );
}
