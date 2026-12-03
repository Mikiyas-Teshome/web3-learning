import { ArrowLeftRight, KeyRound, Lightbulb, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { RichText } from "./rich-text";

const TONES = {
  tip: { icon: Lightbulb, label: "Tip", cls: "border-ok/30 bg-ok-soft", ic: "text-ok" },
  warn: { icon: TriangleAlert, label: "Watch out", cls: "border-warn/30 bg-warn-soft", ic: "text-warn" },
  bridge: { icon: ArrowLeftRight, label: "From your Web2 brain", cls: "border-accent/30 bg-accent-soft", ic: "text-accent" },
  key: { icon: KeyRound, label: "Key idea", cls: "border-line-strong bg-raised", ic: "text-ink" },
} as const;

export function Callout({ tone, title, text }: { tone: keyof typeof TONES; title: string; text: string }) {
  const t = TONES[tone];
  const Icon = t.icon;
  return (
    <aside className={cn("my-6 rounded-xl border p-5", t.cls)}>
      <div className="mb-1.5 flex items-center gap-2">
        <Icon className={cn("size-4", t.ic)} />
        <span className={cn("font-mono text-[11px] uppercase tracking-wider", t.ic)}>{t.label}</span>
      </div>
      <p className="mb-1 font-semibold text-ink">{title}</p>
      <p className="leading-relaxed text-ink-2">
        <RichText text={text} />
      </p>
    </aside>
  );
}
