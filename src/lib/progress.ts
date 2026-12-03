import type { ModuleMeta } from "@/content/curriculum";
import { PASS_MARK } from "./xp";
import type { ExamRecord } from "./store";

type Snapshot = {
  lessons: Record<string, number>;
  steps: Record<string, number>;
  exams: Record<string, ExamRecord>;
};

export function moduleProgress(m: ModuleMeta, s: Snapshot) {
  const lessonsDone = m.lessons.filter((l) => s.lessons[`${m.slug}/${l.slug}`]).length;
  let stepsDone = 0;
  for (let i = 0; i < m.steps; i++) if (s.steps[`${m.slug}/lab/${i}`]) stepsDone++;
  const exam = s.exams[m.slug];
  const examPct = exam ? exam.best / exam.total : 0;
  const examPassed = examPct >= PASS_MARK;
  const units = m.lessons.length + m.steps + 1;
  const done = lessonsDone + stepsDone + (examPassed ? 1 : 0);
  return {
    lessonsDone,
    stepsDone,
    examPct,
    examPassed,
    examTaken: Boolean(exam),
    pct: units === 0 ? 0 : done / units,
    complete: done === units,
    started: done > 0 || Boolean(exam),
  };
}

export function nextAction(metas: ModuleMeta[], s: Snapshot) {
  for (const m of metas) {
    const p = moduleProgress(m, s);
    if (p.complete) continue;
    const lesson = m.lessons.find((l) => !s.lessons[`${m.slug}/${l.slug}`]);
    if (lesson) return { module: m, href: `/learn/${m.slug}/${lesson.slug}`, label: lesson.title, kind: "Lesson" as const };
    if (p.stepsDone < m.steps) return { module: m, href: `/learn/${m.slug}/lab`, label: `Lab · step ${p.stepsDone + 1} of ${m.steps}`, kind: "Lab" as const };
    return { module: m, href: `/learn/${m.slug}/exam`, label: "Module exam", kind: "Exam" as const };
  }
  return null;
}
