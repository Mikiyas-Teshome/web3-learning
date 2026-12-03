import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { MODULES, getModule } from "@/content/curriculum";
import { BlockRenderer, slugify } from "@/components/content/block-renderer";
import { CompleteBar } from "@/components/learn/complete-bar";
import { VisitTracker } from "@/components/learn/visit-tracker";

export function generateStaticParams() {
  return MODULES.flatMap((m) => m.lessons.map((l) => ({ module: m.slug, lesson: l.slug })));
}

type Params = { params: Promise<{ module: string; lesson: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { module: ms, lesson: ls } = await params;
  const l = getModule(ms)?.lessons.find((x) => x.slug === ls);
  return { title: l?.title ?? "Lesson", description: l?.summary };
}

export default async function LessonPage({ params }: Params) {
  const { module: ms, lesson: ls } = await params;
  const m = getModule(ms);
  const i = m?.lessons.findIndex((x) => x.slug === ls) ?? -1;
  if (!m || i < 0) notFound();
  const lesson = m.lessons[i]!;
  const next = m.lessons[i + 1];
  const nextHref = next ? `/learn/${m.slug}/${next.slug}` : `/learn/${m.slug}/lab`;
  const nextLabel = next ? next.title : m.lab.title;
  const toc = lesson.blocks.flatMap((b) => (b.kind === "h" ? [b.text] : []));
  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_200px]">
      <article className="rise mx-auto w-full max-w-3xl">
        <VisitTracker />
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-wider text-muted">
          <span>
            Lesson {i + 1} of {m.lessons.length}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="size-3" /> {lesson.minutes} min
          </span>
        </div>
        <h1 className="mt-3 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">{lesson.title}</h1>
        <p className="mt-4 text-xl leading-relaxed text-muted">{lesson.summary}</p>
        <hr className="my-8 border-line" />
        <BlockRenderer blocks={lesson.blocks} />
        <CompleteBar id={`${m.slug}/${lesson.slug}`} nextHref={nextHref} nextLabel={nextLabel} />
      </article>
      {toc.length > 0 && (
        <nav className="hidden xl:block">
          <div className="sticky top-24">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted">On this page</div>
            <ul className="mt-3 space-y-2 border-l border-line">
              {toc.map((t) => (
                <li key={t}>
                  <a href={`#${slugify(t)}`} className="-ml-px block border-l border-transparent pl-3 text-sm text-muted transition hover:border-ink hover:text-ink">
                    {t}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}
    </div>
  );
}
