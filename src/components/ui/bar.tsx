import { cn } from "@/lib/cn";

export function Bar({ value, tone = "accent", className }: { value: number; tone?: "accent" | "ok" | "flame"; className?: string }) {
  const bg = tone === "ok" ? "bg-ok" : tone === "flame" ? "bg-flame" : "bg-accent";
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-raised", className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-700", bg)} style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }} />
    </div>
  );
}
