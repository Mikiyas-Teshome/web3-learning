"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, FlaskConical, GraduationCap, LayoutGrid } from "lucide-react";
import type { ModuleMeta } from "@/content/curriculum";
import { useSnapshot } from "@/components/ui/use-hydrated-progress";
import { moduleProgress } from "@/lib/progress";
import { Bar } from "@/components/ui/bar";
import { cn } from "@/lib/cn";

export function ModuleSidebar({ meta, prev, next }: { meta: ModuleMeta; prev: ModuleMeta | null; next: ModuleMeta | null }) {
  const path = usePathname();
  const s = useSnapshot();
  const [open, setOpen] = useState(false);
  const p = moduleProgress(meta, s);
  const base = `/learn/${meta.slug}`;
  const item = (href: string, active: boolean, done: boolean, icon: React.ReactNode, label: string, trailing?: React.ReactNode) => (
    <Link
      key={href}
      href={href}
      onClick={() => setOpen(false)}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition",
        active ? "bg-ink text-bg" : "text-ink-2 hover:bg-raised hover:text-ink",
      )}
    >
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-full border",
          done ? "border-ok bg-ok text-bg" : active ? "border-bg/40" : "border-line-strong text-muted",
        )}
      >
        {done ? <Check className="size-3" strokeWidth={3} /> : icon}
      </span>
      <span className="flex-1 truncate">{label}</span>
      {trailing}
    </Link>
  );
  return (
    <aside className="lg:sticky lg:top-24 lg:h-[calc(100dvh-7rem)] lg:overflow-y-auto">
      <div className="rounded-2xl border border-line bg-surface p-4">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-start gap-3 text-left lg:pointer-events-none">
          <div className="flex-1">
            <div className="font-mono text-[11px] uppercase tracking-wider text-muted">Module {meta.number}</div>
            <div className="font-display text-xl leading-tight">{meta.title}</div>
          </div>
          <ChevronDown className={cn("mt-1 size-4 text-muted transition lg:hidden", open && "rotate-180")} />
        </button>
        <div className="mt-3 flex items-center gap-2">
          <Bar value={s.hydrated ? p.pct : 0} tone={p.complete ? "ok" : "accent"} className="flex-1" />
          <span className="font-mono text-[11px] text-muted">{s.hydrated ? Math.round(p.pct * 100) : 0}%</span>
        </div>
        <nav className={cn("mt-4 space-y-0.5", open ? "block" : "hidden lg:block")}>
          {item(base, path === base, false, <LayoutGrid className="size-3" />, "Overview")}
          <div className="px-2.5 pb-1 pt-3 font-mono text-[10px] uppercase tracking-wider text-muted">Lessons</div>
          {meta.lessons.map((l, i) =>
            item(
              `${base}/${l.slug}`,
              path === `${base}/${l.slug}`,
              Boolean(s.lessons[`${meta.slug}/${l.slug}`]),
              <span className="font-mono text-[9px]">{i + 1}</span>,
              l.title,
              <span className="font-mono text-[10px] opacity-60">{l.minutes}m</span>,
            ),
          )}
          <div className="px-2.5 pb-1 pt-3 font-mono text-[10px] uppercase tracking-wider text-muted">Practice</div>
          {item(
            `${base}/lab`,
            path === `${base}/lab`,
            s.hydrated && p.stepsDone === meta.steps,
            <FlaskConical className="size-3" />,
            "Build lab",
            <span className="font-mono text-[10px] opacity-60">
              {p.stepsDone}/{meta.steps}
            </span>,
          )}
          {item(
            `${base}/exam`,
            path === `${base}/exam`,
            p.examPassed,
            <GraduationCap className="size-3" />,
            "Exam",
            p.examTaken ? <span className="font-mono text-[10px] opacity-60">{Math.round(p.examPct * 100)}%</span> : undefined,
          )}
          {item(`${base}#interview`, false, false, <BookOpen className="size-3" />, "Interview prep")}
        </nav>
        <div className={cn("mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4", open ? "grid" : "hidden lg:grid")}>
          {prev ? (
            <Link href={`/learn/${prev.slug}`} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-ink">
              <ChevronLeft className="size-3.5" /> Module {prev.number}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/learn/${next.slug}`} className="flex items-center justify-end gap-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-ink">
              Module {next.number} <ChevronRight className="size-3.5" />
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
