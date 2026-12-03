import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, FolderGit2, Rocket } from "lucide-react";
import { MODULES, getModule, stepKey } from "@/content/curriculum";
import { CodeBlock } from "@/components/content/code-block";
import { RichText } from "@/components/content/rich-text";
import { StepToggle, LabProgress } from "@/components/learn/lab-controls";
import { VisitTracker } from "@/components/learn/visit-tracker";

export function generateStaticParams() {
  return MODULES.map((m) => ({ module: m.slug }));
}

type Params = { params: Promise<{ module: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { module: slug } = await params;
  return { title: `Lab · ${getModule(slug)?.lab.title ?? ""}` };
}

export default async function LabPage({ params }: Params) {
  const { module: slug } = await params;
  const m = getModule(slug);
  if (!m) notFound();
  const keys = m.lab.steps.map((_, i) => stepKey(m.slug, i));
  return (
    <article className="rise mx-auto max-w-3xl">
      <VisitTracker />
      <div className="font-mono text-[11px] uppercase tracking-wider text-muted">Build lab</div>
      <h1 className="mt-3 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">{m.lab.title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-2">
        <RichText text={m.lab.intro} />
      </p>
      <div className="mt-5 flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 font-mono text-xs text-muted">
        <FolderGit2 className="size-4" /> <span className="truncate">{m.lab.repo}</span>
      </div>
      <LabProgress keys={keys} />

      <ol className="relative mt-10">
        {m.lab.steps.map((step, i) => (
          <li key={i} id={`step-${i + 1}`} className="relative scroll-mt-24 pb-12 pl-14 last:pb-0">
            <span className="absolute bottom-0 left-[19px] top-10 w-px bg-line" />
            <StepToggle id={keys[i]!} n={i + 1} />
            <h2 className="pt-1.5 text-2xl font-semibold tracking-tight">{step.title}</h2>
            <div className="prose-lesson">
              {step.body.map((p, j) => (
                <p key={j} className="my-3">
                  <RichText text={p} />
                </p>
              ))}
            </div>
            {step.snippets?.map((s, j) => (
              <CodeBlock key={j} snippet={s} />
            ))}
            {step.expect && (
              <div className="mt-4 rounded-xl border border-ok/30 bg-ok-soft px-4 py-3 text-sm text-ink-2">
                <span className="mr-2 font-mono text-[11px] uppercase tracking-wider text-ok">Expect</span>
                <RichText text={step.expect} />
              </div>
            )}
          </li>
        ))}
      </ol>

      <section className="mt-14 rounded-2xl border border-line bg-surface p-6">
        <h2 className="flex items-center gap-2 font-display text-3xl">
          <Rocket className="size-5 text-flame" /> Stretch challenges
        </h2>
        <p className="mt-1 text-sm text-muted">No solutions given. This is where the real learning happens. Paste your attempt to Claude for review.</p>
        <ol className="mt-4 space-y-3">
          {m.lab.challenges.map((c, i) => (
            <li key={i} className="flex gap-3 text-ink-2">
              <span className="font-mono text-sm text-flame">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <RichText text={c} />
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Link
        href={`/learn/${m.slug}/exam`}
        className="group mt-8 flex items-center justify-between rounded-2xl bg-ink p-6 text-bg transition hover:opacity-95"
      >
        <div>
          <div className="font-mono text-[11px] uppercase tracking-wider opacity-60">Next</div>
          <div className="font-display text-3xl">Take the module exam</div>
        </div>
        <ArrowRight className="size-6 transition group-hover:translate-x-1" />
      </Link>
    </article>
  );
}
