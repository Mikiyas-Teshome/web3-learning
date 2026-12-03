"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useProgress } from "@/lib/store";

export function VisitTracker() {
  const path = usePathname();
  const visit = useProgress((s) => s.visit);
  const hydrated = useProgress((s) => s.hydrated);
  useEffect(() => {
    if (hydrated) visit(path);
  }, [hydrated, path, visit]);
  return null;
}
