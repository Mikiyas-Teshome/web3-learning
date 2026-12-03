import type { Module, Phase } from "./types";
import { foundations } from "./modules/01-how-ethereum-works";
import { solidityBasics } from "./modules/02-solidity-basics";
import { foundryTesting } from "./modules/03-foundry-testing";
import { erc20 } from "./modules/04-erc20-tokens";
import { security } from "./modules/05-security";
import { dappFrontend } from "./modules/06-dapp-frontend";
import { dappBackend } from "./modules/07-dapp-backend";
import { defiStaking } from "./modules/08-defi-staking";
import { nfts } from "./modules/09-nfts-marketplace";
import { upgrades } from "./modules/10-upgrades-gas";
import { accountAbstraction } from "./modules/11-account-abstraction";
import { shipIt } from "./modules/12-ship-it";

export const PHASES: Phase[] = [
  { id: "foundations", title: "Foundations", blurb: "How the chain really works, your first contracts, and a professional test-first workflow." },
  { id: "tokens", title: "Tokens & Security", blurb: "The standards every client asks for and the bug classes that drain them." },
  { id: "fullstack", title: "Full-stack dApps", blurb: "Your Web2 superpower: wallets, typed contract calls, SIWE auth and event indexing." },
  { id: "products", title: "Real Products", blurb: "DeFi math, NFT marketplaces and contracts that can be upgraded safely." },
  { id: "frontier", title: "Frontier & Career", blurb: "Smart accounts, AI agents with on-chain limits, and turning the work into income." },
];

export const MODULES: Module[] = [
  foundations,
  solidityBasics,
  foundryTesting,
  erc20,
  security,
  dappFrontend,
  dappBackend,
  defiStaking,
  nfts,
  upgrades,
  accountAbstraction,
  shipIt,
];

export function getModule(slug: string) {
  return MODULES.find((m) => m.slug === slug);
}

export function moduleIndex(slug: string) {
  return MODULES.findIndex((m) => m.slug === slug);
}

export function lessonKey(moduleSlug: string, lessonSlug: string) {
  return `${moduleSlug}/${lessonSlug}`;
}

export function stepKey(moduleSlug: string, index: number) {
  return `${moduleSlug}/lab/${index}`;
}

export function interviewKey(moduleSlug: string, index: number) {
  return `${moduleSlug}/iv/${index}`;
}

export function modulesInPhase(phaseId: string) {
  return MODULES.filter((m) => m.phase === phaseId);
}

export function totalLessons() {
  return MODULES.reduce((n, m) => n + m.lessons.length, 0);
}

export function totalSteps() {
  return MODULES.reduce((n, m) => n + m.lab.steps.length, 0);
}

export function totalQuestions() {
  return MODULES.reduce((n, m) => n + m.exam.length, 0);
}

export type ModuleMeta = {
  slug: string;
  title: string;
  tagline: string;
  hours: string;
  phase: string;
  number: number;
  lessons: { slug: string; title: string; minutes: number }[];
  steps: number;
  questions: number;
};

export function moduleMeta(): ModuleMeta[] {
  return MODULES.map((m, i) => ({
    slug: m.slug,
    title: m.title,
    tagline: m.tagline,
    hours: m.hours,
    phase: m.phase,
    number: i + 1,
    lessons: m.lessons.map((l) => ({ slug: l.slug, title: l.title, minutes: l.minutes })),
    steps: m.lab.steps.length,
    questions: m.exam.length,
  }));
}
