import type { Metadata } from "next";
import { MODULES } from "@/content/curriculum";
import { ExamRunner } from "@/components/learn/exam-runner";

export const metadata: Metadata = { title: "Final exam" };

export default function FinalExamPage() {
  const pool = MODULES.flatMap((m, i) => m.exam.map((q) => ({ ...q, source: `Module ${i + 1} · ${m.title}` })));
  return (
    <main className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
      <ExamRunner examId="final" title="Final exam: the whole stack" questions={pool} sample={30} />
    </main>
  );
}
