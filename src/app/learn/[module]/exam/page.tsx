import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MODULES, getModule, moduleIndex } from "@/content/curriculum";
import { ExamRunner } from "@/components/learn/exam-runner";
import { VisitTracker } from "@/components/learn/visit-tracker";

export function generateStaticParams() {
  return MODULES.map((m) => ({ module: m.slug }));
}

type Params = { params: Promise<{ module: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { module: slug } = await params;
  return { title: `Exam · ${getModule(slug)?.title ?? ""}` };
}

export default async function ExamPage({ params }: Params) {
  const { module: slug } = await params;
  const m = getModule(slug);
  if (!m) notFound();
  const next = MODULES[moduleIndex(slug) + 1];
  return (
    <>
      <VisitTracker />
      <ExamRunner examId={m.slug} title={m.title} questions={m.exam} nextHref={next ? `/learn/${next.slug}` : "/final-exam"} />
    </>
  );
}
