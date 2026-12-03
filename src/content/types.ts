export type CodeLang =
  | "solidity"
  | "typescript"
  | "tsx"
  | "bash"
  | "json"
  | "toml"
  | "sql"
  | "graphql"
  | "yaml"
  | "text"
  | "diff";

export type Snippet = {
  lang: CodeLang;
  file?: string;
  code: string;
  highlight?: number[];
};

export type DemoId = "chain" | "gas" | "units" | "reentrancy" | "rewards" | "abi";

export type Block =
  | { kind: "p"; text: string }
  | { kind: "h"; text: string }
  | { kind: "code"; snippet: Snippet }
  | { kind: "callout"; tone: "tip" | "warn" | "bridge" | "key"; title: string; text: string }
  | { kind: "list"; items: string[]; ordered?: boolean }
  | { kind: "compare"; left: string; right: string; rows: [string, string][] }
  | { kind: "terms"; items: [string, string][] }
  | { kind: "demo"; id: DemoId };

export type Lesson = {
  slug: string;
  title: string;
  minutes: number;
  summary: string;
  blocks: Block[];
};

export type LabStep = {
  title: string;
  body: string[];
  snippets?: Snippet[];
  expect?: string;
};

export type Lab = {
  title: string;
  intro: string;
  repo: string;
  steps: LabStep[];
  challenges: string[];
};

export type Question = {
  q: string;
  options: string[];
  answer: number;
  why: string;
};

export type Interview = {
  q: string;
  a: string;
};

export type Phase = {
  id: string;
  title: string;
  blurb: string;
};

export type Module = {
  slug: string;
  phase: string;
  title: string;
  tagline: string;
  hours: string;
  outcomes: string[];
  lessons: Lesson[];
  lab: Lab;
  exam: Question[];
  interview: Interview[];
  checkpoint: string;
};
