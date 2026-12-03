import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, FlaskConical, GraduationCap, Target } from "lucide-react";
import { MODULES, PHASES, getModule, moduleIndex } from "@/content/curriculum";
import { RichText } from "@/components/content/rich-text";
import { LessonState } from "@/components/learn/lesson-state";
import { InterviewDeck } from "@/components/learn/interview-deck";

export function generateStaticParams() {
  return MODULES.map((m) => ({ module: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ module: string }> }): Promise<Metadata> {
  const { module: slug } = await params;
  return { title: getModule(slug)?.title ?? "Module" };
}

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module: slug } = await params;
  const m = getModule(slug);
  if (!m) notFound();
  const n = moduleIndex(slug) + 1;
  const phase = PHASES.find((p) => p.id === m.phase);
  const minutes = m.lessons.reduce((a, l) => a + l.minutes, 0);
  return (
    <article className="rise">
      <header className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 sm:p-10">
        <div className="glow pointer-events-none absolute inset-0 opacity-80" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted">
            <span className="rounded-full bg-ink px-2 py-0.5 text-bg">Block #{String(n).padStart(2, "0")}</span>
            <span>{phase?.title}</span>
            <span className="flex items-center gap-1">
              <Clock className="size-3" /> {m.hours}
            </span>
          </div>
          <h1 className="mt-4 font-display text-5xl leading-[1] tracking-tight sm:text-6xl">{m.title}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">
            <RichText text={m.tagline} />
          </p>
          <Link
            href={`/learn/${m.slug}/${m.lessons[0]!.slug}`}
            className="group mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-ink pl-5 pr-4 text-sm font-medium text-bg"
          >
            Start lesson 1 <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      </header>

      <section className="mt-10">
        <h2 className="flex items-center gap-2 font-display text-3xl">
          <Target className="size-5 text-accent" /> You will be able to
        </h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {m.outcomes.map((o) => (
            <li key={o} className="flex gap-3 rounded-xl border border-line bg-surface p-4 text-[15px] leading-snug text-ink-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" />
              <span>
                <RichText text={o} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-3xl">Lessons</h2>
          <span className="font-mono text-xs text-muted">{minutes} min reading + demos</span>
        </div>
        <ol className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {m.lessons.map((l, i) => (
            <li key={l.slug}>
              <Link href={`/learn/${m.slug}/${l.slug}`} className="group flex items-center gap-4 p-4 transition hover:bg-raised sm:p-5">
                <LessonState id={`${m.slug}/${l.slug}`} n={i + 1} />
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-ink group-hover:text-accent">{l.title}</div>
                  <div className="mt-0.5 text-sm text-muted">{l.summary}</div>
                </div>
                <span className="font-mono text-xs text-muted">{l.minutes}m</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link href={`/learn/${m.slug}/lab`} className="group rounded-2xl border border-line bg-surface p-6 transition hover:border-line-strong hover:shadow-card">
          <FlaskConical className="size-6 text-accent" />
          <h3 className="mt-3 font-display text-2xl">{m.lab.title}</h3>
          <p className="mt-1 text-sm text-muted">
            {m.lab.steps.length} guided steps · {m.lab.challenges.length} stretch challenges
          </p>
        </Link>
        <Link href={`/learn/${m.slug}/exam`} className="group rounded-2xl border border-line bg-surface p-6 transition hover:border-line-strong hover:shadow-card">
          <GraduationCap className="size-6 text-ok" />
          <h3 className="mt-3 font-display text-2xl">Module exam</h3>
          <p className="mt-1 text-sm text-muted">{m.exam.length} questions · pass at 70% · retake any time to beat your best</p>
        </Link>
      </section>

      <section id="interview" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-3xl">Interview prep</h2>
        <p className="mt-1 text-muted">Answer out loud first, then reveal the model answer. Rehearsing each one gives XP.</p>
        <InterviewDeck moduleSlug={m.slug} items={m.interview} />
      </section>

      <section className="mt-12 rounded-2xl border border-dashed border-line-strong p-6">
        <div className="font-mono text-[11px] uppercase tracking-wider text-muted">Checkpoint: you are done when</div>
        <p className="mt-2 text-lg text-ink">
          <RichText text={m.checkpoint} />
        </p>
      </section>
    </article>
  );
}
