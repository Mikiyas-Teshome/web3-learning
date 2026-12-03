"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { dayKey } from "./dates";
import { PASS_MARK, XP } from "./xp";

export type ExamAttempt = { score: number; total: number; at: number };

export type ExamRecord = { best: number; total: number; attempts: ExamAttempt[] };

type State = {
  lessons: Record<string, number>;
  steps: Record<string, number>;
  interviews: Record<string, number>;
  exams: Record<string, ExamRecord>;
  activity: Record<string, number>;
  xp: number;
  dailyGoal: number;
  lastVisited: string | null;
  startedAt: number | null;
  hydrated: boolean;
};

type Actions = {
  completeLesson: (id: string) => void;
  uncompleteLesson: (id: string) => void;
  toggleStep: (id: string) => void;
  markInterview: (id: string) => void;
  recordExam: (id: string, score: number, total: number) => { xp: number; passed: boolean; best: boolean };
  visit: (path: string) => void;
  setDailyGoal: (goal: number) => void;
  reset: () => void;
  importState: (raw: string) => boolean;
};

const initial: Omit<State, "hydrated"> = {
  lessons: {},
  steps: {},
  interviews: {},
  exams: {},
  activity: {},
  xp: 0,
  dailyGoal: 60,
  lastVisited: null,
  startedAt: null,
};

function earn(state: State, amount: number) {
  const key = dayKey();
  return {
    xp: state.xp + amount,
    activity: { ...state.activity, [key]: (state.activity[key] ?? 0) + amount },
    startedAt: state.startedAt ?? Date.now(),
  };
}

export const useProgress = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      hydrated: false,
      completeLesson: (id) => {
        const s = get();
        if (s.lessons[id]) return;
        set({ lessons: { ...s.lessons, [id]: Date.now() }, ...earn(s, XP.lesson) });
      },
      uncompleteLesson: (id) => {
        const s = get();
        const next = { ...s.lessons };
        delete next[id];
        set({ lessons: next });
      },
      toggleStep: (id) => {
        const s = get();
        if (s.steps[id]) {
          const next = { ...s.steps };
          delete next[id];
          set({ steps: next });
          return;
        }
        set({ steps: { ...s.steps, [id]: Date.now() }, ...earn(s, XP.step) });
      },
      markInterview: (id) => {
        const s = get();
        if (s.interviews[id]) return;
        set({ interviews: { ...s.interviews, [id]: Date.now() }, ...earn(s, XP.interview) });
      },
      recordExam: (id, score, total) => {
        const s = get();
        const prev = s.exams[id];
        const prevBest = prev?.best ?? 0;
        const passed = score / total >= PASS_MARK;
        const wasPassed = prev ? prev.best / prev.total >= PASS_MARK : false;
        const improvement = Math.max(0, score - prevBest);
        const gained = improvement * XP.examPerCorrect + (passed && !wasPassed ? XP.examPassBonus : 0);
        const record: ExamRecord = {
          best: Math.max(prevBest, score),
          total,
          attempts: [...(prev?.attempts ?? []), { score, total, at: Date.now() }].slice(-20),
        };
        const key = dayKey();
        set({
          exams: { ...s.exams, [id]: record },
          xp: s.xp + gained,
          activity: { ...s.activity, [key]: (s.activity[key] ?? 0) + Math.max(gained, 1) },
          startedAt: s.startedAt ?? Date.now(),
        });
        return { xp: gained, passed, best: score > prevBest };
      },
      visit: (path) => set({ lastVisited: path }),
      setDailyGoal: (goal) => set({ dailyGoal: goal }),
      reset: () => set({ ...initial }),
      importState: (raw) => {
        try {
          const parsed = JSON.parse(raw) as Partial<State>;
          if (typeof parsed !== "object" || parsed === null) return false;
          set({ ...initial, ...parsed, hydrated: true });
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: "web3-by-building",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: ({ hydrated: _h, ...rest }) => rest,
    },
  ),
);

export function hydrateProgress() {
  const done = () => useProgress.setState({ hydrated: true });
  const result = useProgress.persist.rehydrate();
  if (result instanceof Promise) result.then(done);
  else done();
}
