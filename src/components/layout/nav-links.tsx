"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/learn", label: "Curriculum" },
  { href: "/progress", label: "Progress" },
  { href: "/final-exam", label: "Final exam" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="no-scrollbar flex items-center gap-1 overflow-x-auto">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition",
              active ? "bg-ink text-bg" : "text-muted hover:bg-raised hover:text-ink",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
