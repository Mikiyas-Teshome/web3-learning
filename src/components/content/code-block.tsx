import { FileCode2, Terminal } from "lucide-react";
import type { Snippet } from "@/content/types";
import { highlight } from "@/lib/highlight";
import { CopyButton } from "./copy-button";

const LABEL: Record<string, string> = {
  solidity: "Solidity",
  typescript: "TypeScript",
  tsx: "TSX",
  bash: "Terminal",
  json: "JSON",
  toml: "TOML",
  sql: "SQL",
  graphql: "GraphQL",
  yaml: "YAML",
  diff: "Diff",
  text: "Text",
};

export async function CodeBlock({ snippet }: { snippet: Snippet }) {
  const html = await highlight(snippet.code, snippet.lang, snippet.highlight);
  const isShell = snippet.lang === "bash";
  const Icon = isShell ? Terminal : FileCode2;
  return (
    <figure className="code-frame my-6 overflow-hidden rounded-xl border border-line bg-code shadow-card">
      <figcaption className="flex items-center gap-3 border-b border-line bg-surface/60 px-3 py-2">
        <span className="flex gap-1.5">
          <i className="size-2.5 rounded-full bg-line-strong" />
          <i className="size-2.5 rounded-full bg-line-strong" />
          <i className="size-2.5 rounded-full bg-line-strong" />
        </span>
        <span className="flex min-w-0 items-center gap-1.5 font-mono text-xs text-ink-2">
          <Icon className="size-3.5 shrink-0 text-muted" />
          <span className="truncate">{snippet.file ?? LABEL[snippet.lang]}</span>
        </span>
        <span className="ml-auto flex items-center gap-2">
          {snippet.file && <span className="hidden font-mono text-[11px] uppercase tracking-wider text-muted sm:inline">{LABEL[snippet.lang]}</span>}
          <CopyButton text={snippet.code} />
        </span>
      </figcaption>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </figure>
  );
}
