import { Sparkles } from "lucide-react";

export function DemoFrame({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="not-prose my-8 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-raised/60 px-5 py-3">
        <span className="flex items-center gap-1.5 rounded-full bg-accent px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-ink">
          <Sparkles className="size-3" /> Live
        </span>
        <h4 className="font-semibold text-ink">{title}</h4>
        <p className="w-full text-sm text-muted sm:ml-auto sm:w-auto">{hint}</p>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-mono text-[11px] uppercase tracking-wider text-muted">{label}</span>
      {children}
    </label>
  );
}

export const inputCls =
  "h-10 w-full rounded-lg border border-line bg-bg px-3 font-mono text-sm text-ink outline-none transition focus:border-accent";

export const btnCls =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-bg transition hover:opacity-90 disabled:opacity-40";

export const ghostCls =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition hover:border-line-strong hover:bg-raised disabled:opacity-40";
