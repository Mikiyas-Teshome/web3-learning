"use client";

import { useShallow } from "zustand/react/shallow";
import { useProgress } from "@/lib/store";

export function useSnapshot() {
  return useProgress(
    useShallow((s) => ({
      hydrated: s.hydrated,
      lessons: s.lessons,
      steps: s.steps,
      exams: s.exams,
      activity: s.activity,
      xp: s.xp,
      dailyGoal: s.dailyGoal,
      interviews: s.interviews,
      lastVisited: s.lastVisited,
    })),
  );
}
