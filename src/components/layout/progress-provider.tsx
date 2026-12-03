"use client";

import { useEffect } from "react";
import { hydrateProgress } from "@/lib/store";

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    hydrateProgress();
  }, []);
  return children;
}
