export function dayKey(date: Date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function computeStreak(activity: Record<string, number>, today: Date = new Date()) {
  const active = (d: Date) => (activity[dayKey(d)] ?? 0) > 0;
  let cursor = active(today) ? today : addDays(today, -1);
  let current = 0;
  while (active(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  const keys = Object.keys(activity)
    .filter((k) => (activity[k] ?? 0) > 0)
    .sort();
  let longest = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of keys) {
    const d = new Date(`${k}T00:00:00`);
    run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest, activeToday: active(today) };
}

export function lastNDays(n: number, today: Date = new Date()) {
  return Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
}

export function formatRelative(ts: number) {
  const diff = Date.now() - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}
