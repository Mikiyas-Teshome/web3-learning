import type { Metadata } from "next";
import { PHASES, moduleMeta } from "@/content/curriculum";
import { CurriculumMap } from "@/components/learn/curriculum-map";

export const metadata: Metadata = { title: "Curriculum" };

export default function CurriculumPage() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
      <p className="font-mono text-xs uppercase tracking-wider text-muted">The path</p>
      <h1 className="mt-2 font-display text-5xl tracking-tight sm:text-6xl">
        Twelve blocks to <em className="text-accent">Web3 full-stack</em>
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-2">
        Each module has theory you can explain in an interview, a step-by-step lab with real code, a scored exam and model interview answers. Do them in order: every lab builds on the last.
      </p>
      <CurriculumMap metas={moduleMeta()} phases={PHASES} />
    </main>
  );
}
