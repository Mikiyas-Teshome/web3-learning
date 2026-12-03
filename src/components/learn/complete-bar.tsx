"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { useProgress } from "@/lib/store";
import { XP } from "@/lib/xp";

export function CompleteBar({ id, nextHref, nextLabel }: { id: string; nextHref: string; nextLabel: string }) {
  const router = useRouter();
  const done = useProgress((s) => Boolean(s.lessons[id]));
  const complete = useProgress((s) => s.completeLesson);
  const undo = useProgress((s) => s.uncompleteLesson);
  return (
    <div className="mt-16 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
      {done ? (
        <div className="flex flex-wrap items-center gap-4">
          <span className="pop grid size-11 place-items-center rounded-full bg-ok text-bg">
            <Check className="size-5" strokeWidth={3} />
          </span>
          <div className="flex-1">
            <div className="font-medium">Lesson complete</div>
            <button type="button" onClick={() => undo(id)} className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
              <RotateCcw className="size-3" /> mark as not done
            </button>
          </div>
          <Link href={nextHref} className="group inline-flex h-11 items-center gap-2 rounded-full bg-ink pl-5 pr-4 text-sm font-medium text-bg">
            Next: {nextLabel} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1">
            <div className="font-medium">Can you explain this lesson to a colleague?</div>
            <div className="text-sm text-muted">If yes, lock it in and move on. +{XP.lesson} XP</div>
          </div>
          <button
            type="button"
            onClick={() => {
              complete(id);
              router.push(nextHref);
            }}
            className="group inline-flex h-11 items-center gap-2 rounded-full bg-accent pl-5 pr-4 text-sm font-medium text-accent-ink"
          >
            Complete & continue <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </button>
        </div>
      )}
    </div>
  );
}
