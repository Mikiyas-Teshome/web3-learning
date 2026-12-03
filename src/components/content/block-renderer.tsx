import type { Block } from "@/content/types";
import { CodeBlock } from "./code-block";
import { Callout } from "./callout";
import { RichText } from "./rich-text";
import { Demo } from "@/components/demos/demo";

export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose-lesson">
      {blocks.map((b, i) => {
        switch (b.kind) {
          case "p":
            return (
              <p key={i} className="my-4">
                <RichText text={b.text} />
              </p>
            );
          case "h":
            return (
              <h3 key={i} id={slugify(b.text)} className="mb-3 mt-12 font-display text-3xl tracking-tight text-ink">
                {b.text}
              </h3>
            );
          case "code":
            return <CodeBlock key={i} snippet={b.snippet} />;
          case "callout":
            return <Callout key={i} tone={b.tone} title={b.title} text={b.text} />;
          case "list": {
            const Tag = b.ordered ? "ol" : "ul";
            return (
              <Tag key={i} className="my-5 space-y-2.5">
                {b.items.map((item, j) => (
                  <li key={j} className="flex gap-3 leading-relaxed text-ink-2">
                    <span className="mt-[3px] grid size-5 shrink-0 place-items-center rounded-full bg-raised font-mono text-[10px] text-muted">
                      {b.ordered ? j + 1 : "•"}
                    </span>
                    <span>
                      <RichText text={item} />
                    </span>
                  </li>
                ))}
              </Tag>
            );
          }
          case "compare":
            return (
              <div key={i} className="my-6 overflow-hidden rounded-xl border border-line">
                <div className="grid grid-cols-2 border-b border-line bg-raised font-mono text-[11px] uppercase tracking-wider text-muted">
                  <div className="px-4 py-2.5">{b.left}</div>
                  <div className="border-l border-line px-4 py-2.5 text-accent">{b.right}</div>
                </div>
                {b.rows.map(([l, r], j) => (
                  <div key={j} className="grid grid-cols-2 border-b border-line text-[15px] last:border-0">
                    <div className="px-4 py-3 text-ink-2">
                      <RichText text={l} />
                    </div>
                    <div className="border-l border-line bg-surface px-4 py-3 text-ink">
                      <RichText text={r} />
                    </div>
                  </div>
                ))}
              </div>
            );
          case "terms":
            return (
              <dl key={i} className="my-6 grid gap-2 sm:grid-cols-2">
                {b.items.map(([t, d], j) => (
                  <div key={j} className="rounded-lg border border-line bg-surface px-4 py-3">
                    <dt className="font-mono text-[13px] font-semibold text-ink">{t}</dt>
                    <dd className="mt-0.5 text-[14px] leading-snug text-muted">
                      <RichText text={d} />
                    </dd>
                  </div>
                ))}
              </dl>
            );
          case "demo":
            return <Demo key={i} id={b.id} />;
        }
      })}
    </div>
  );
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
