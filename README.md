# Web3 by Building

A hands-on, full-stack Web3 curriculum built as a Next.js 16 app. It's written for a developer who already ships React, Node and SQL and wants to ship smart contracts, dApps and indexers.

## What's inside

- **12 modules in 5 phases**: Foundations → Tokens & Security → Full-stack dApps → Real Products → Frontier & Career
- **Lessons** with Web2→Web3 bridges, syntax-highlighted code and live demos (break and mine a blockchain, an EIP-1559 fee calculator, a unit converter, a function selector / calldata encoder, a reentrancy attack tracer, a reward-per-token simulator)
- **Build labs**: step-by-step projects with real code: PiggyBank, a Foundry test suite, ERC-20 + permit, exploits and fixes, a Next.js 16 + wagmi v3 dApp, Ponder + SIWE backend, StakingRewards, an NFT marketplace with signed listings, UUPS upgrades, an AI agent wallet with on-chain limits, and a capstone
- **Exams**: per module, with exam or practice mode, keyboard shortcuts, scored review and best-score tracking, plus a 30-question final exam
- **Interview prep**: model answers you rehearse out loud
- **Progress**: XP, levels and ranks, daily streaks with a goal, a 52-week activity heatmap, exam score history, and export/import of your data

## Run

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

```bash
pnpm verify
```

Runs typecheck, the no-comments rule and a production build.

## Stack

Next.js 16 (App Router, all routes statically generated) · React 19 · Tailwind CSS v4 · Shiki · Zustand (persisted to localStorage) · lucide-react

The original single-page reference lives in `reference/`.
