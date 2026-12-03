import Link from "next/link";
import { NavLinks } from "./nav-links";
import { StreakChip } from "./streak-chip";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="relative grid size-8 place-items-center rounded-lg bg-ink text-bg">
            <span className="absolute inset-1.5 rounded-[5px] border border-bg/40" />
            <span className="font-mono text-[11px] font-semibold">0x</span>
          </span>
          <span className="hidden font-display text-[22px] leading-none tracking-tight sm:block">
            Web3 <em className="text-muted">by</em> Building
          </span>
        </Link>
        <NavLinks />
        <div className="ml-auto flex items-center gap-2">
          <StreakChip />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
