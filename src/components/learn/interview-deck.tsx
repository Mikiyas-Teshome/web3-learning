"use client";

import { useState } from "react";
import { Check, Eye, MessageSquareQuote } from "lucide-react";
import type { Interview } from "@/content/types";
import { interviewKey } from "@/content/curriculum";
import { useProgress } from "@/lib/store";
import { RichText } from "@/components/content/rich-text";
import { cn } from "@/lib/cn";

export function InterviewDeck({ moduleSlug, items }: { moduleSlug: string; items: Interview[] }) {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const done = useProgress((s) => s.interviews);
  const mark = useProgress((s) => s.markInterview);
  return (
    <div className="mt-5 space-y-3">
      {items.map((it, i) => {
        const id = interviewKey(moduleSlug, i);
        const rehearsed = Boolean(done[id]);
        return (
          <div key={i} className={cn("rounded-2xl border bg-surface p-5 transition", rehearsed ? "border-ok/40" : "border-line")}>
            <div className="flex items-start gap-3">
              <MessageSquareQuote className="mt-0.5 size-5 shrink-0 text-accent" />
              <p className="flex-1 font-medium text-ink">{it.q}</p>
            </div>
            {open[i] ? (
              <div className="rise mt-4 border-l-2 border-accent pl-4 leading-relaxed text-ink-2">
                <RichText text={it.a} />
                <div className="mt-4">
                  <button
                    type="button"
                    disabled={rehearsed}
                    onClick={() => mark(id)}
                    className={cn(
                      "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium transition",
                      rehearsed ? "bg-ok-soft text-ok" : "bg-ink text-bg hover:opacity-90",
                    )}
                  >
                    <Check className="size-4" /> {rehearsed ? "Rehearsed" : "I said it out loud (+5 XP)"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setOpen((o) => ({ ...o, [i]: true }))}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-full border border-line px-4 text-sm text-ink-2 transition hover:border-line-strong hover:text-ink"
              >
                <Eye className="size-4" /> Reveal model answer
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
