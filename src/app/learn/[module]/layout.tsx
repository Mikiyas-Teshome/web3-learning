import { notFound } from "next/navigation";
import { MODULES, moduleIndex, moduleMeta } from "@/content/curriculum";
import { ModuleSidebar } from "@/components/learn/module-sidebar";

export function generateStaticParams() {
  return MODULES.map((m) => ({ module: m.slug }));
}

export default async function ModuleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ module: string }> }) {
  const { module: slug } = await params;
  const i = moduleIndex(slug);
  if (i < 0) notFound();
  const metas = moduleMeta();
  const meta = metas[i]!;
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-12">
      <ModuleSidebar meta={meta} prev={metas[i - 1] ?? null} next={metas[i + 1] ?? null} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
