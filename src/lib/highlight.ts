import "server-only";
import { createHighlighter, type Highlighter } from "shiki";
import type { CodeLang } from "@/content/types";

const LANGS = ["solidity", "typescript", "tsx", "bash", "json", "toml", "sql", "graphql", "yaml", "diff"] as const;

let instance: Promise<Highlighter> | null = null;

function highlighter() {
  instance ??= createHighlighter({
    themes: ["github-light-default", "vesper"],
    langs: [...LANGS],
  });
  return instance;
}

export async function highlight(code: string, lang: CodeLang, lines: number[] = []) {
  const h = await highlighter();
  const marked = new Set(lines);
  return h.codeToHtml(code.replace(/\n$/, ""), {
    lang: lang === "text" ? "text" : lang,
    themes: { light: "github-light-default", dark: "vesper" },
    defaultColor: false,
    transformers: [
      {
        line(node, line) {
          if (marked.has(line)) this.addClassToHast(node, "hl");
        },
      },
    ],
  });
}
