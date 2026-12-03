export const XP = {
  lesson: 25,
  step: 10,
  examPerCorrect: 5,
  examPassBonus: 40,
  interview: 5,
} as const;

export const PASS_MARK = 0.7;

export const LEVELS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200];

export function levelFor(xp: number) {
  let level = 1;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= (LEVELS[i] ?? Infinity)) level = i + 1;
  }
  const floor = LEVELS[level - 1] ?? 0;
  const ceil = LEVELS[level] ?? floor + 1500;
  return { level, floor, ceil, pct: Math.min(1, (xp - floor) / (ceil - floor)) };
}

export const RANKS = [
  "Curious Dev",
  "Block Reader",
  "Hash Hunter",
  "Contract Writer",
  "Test Wrangler",
  "Token Smith",
  "Bug Hunter",
  "dApp Builder",
  "Indexer",
  "DeFi Engineer",
  "Upgrade Surgeon",
  "Account Abstractor",
  "Protocol Engineer",
  "Web3 Full-Stack",
  "Auditor Mind",
];

export function rankFor(level: number) {
  return RANKS[Math.min(level, RANKS.length) - 1] ?? "Curious Dev";
}
