import type { Module } from "../types";

export const shipIt: Module = {
  slug: "ship-it",
  phase: "frontier",
  title: "Ship it: production, L2s and your career",
  tagline: "Turn the course into a launch-ready capstone and a portfolio that gets you hired or booked as a Web3 full-stack engineer.",
  hours: "10+ hrs",
  outcomes: [
    "Run a production launch checklist: ownership, timelocks, monitoring, incident response",
    "Deploy deterministically to multiple chains with CREATE2",
    "Know the L2 differences that break naive code",
    "Structure a monorepo with contracts, web and indexer sharing generated types",
    "Present your work as case studies with live links, tests and audits",
    "Answer dApp system-design interviews end to end",
  ],
  lessons: [
    {
      slug: "production-checklist",
      title: "The launch checklist",
      minutes: 18,
      summary: "What separates a hackathon demo from something you'd let strangers put money into.",
      blocks: [
        { kind: "list", items: [
          "**Code**: 100% branch coverage on core logic, invariants at ci-profile runs, fork tests, Slither triaged, a written threat model.",
          "**Review**: an external audit or competitive review for anything holding meaningful value. At minimum, a peer review plus your own SELF_AUDIT.md.",
          "**Keys**: deployer key never reused. Ownership transferred to a **Safe** multisig (e.g. 2-of-3 on separate hardware wallets) right after deploy.",
          "**Governance**: admin actions and upgrades behind a **TimelockController**. An emergency `pause()` held by a separate guardian role that cannot move funds.",
          "**Launch limits**: deposit caps or a guarded launch period. Raise the caps as confidence grows.",
          "**Verification**: every contract verified, addresses published in the README and docs, deployment artifacts committed.",
          "**Monitoring**: alerts on admin events, large flows, paused state and failed txs (Tenderly alerts, Forta, or your own Ponder + webhook).",
          "**Incident response**: who can pause, how you reach them at 3am, a pre-written status message, and the bug bounty contact (Immunefi).",
        ] },
        { kind: "callout", tone: "bridge", title: "It's your SRE playbook, with no rollbacks", text: "You can't hotfix a deployed immutable contract or restore from backup. Treat launch like a database migration you can never revert: staged rollout, kill switch, alerting, runbook." },
      ],
    },
    {
      slug: "l2-multichain",
      title: "L2s and multi-chain deployment",
      minutes: 16,
      summary: "Same Solidity, different chains. Here's what actually differs.",
      blocks: [
        { kind: "terms", items: [
          ["block.number on Arbitrum", "Returns an approximate **L1** block number. Use timestamps for time logic"],
          ["block.timestamp", "Sequencers set it. Fine for minutes or hours, not seconds"],
          ["Gas model", "Execution is cheap, L1 data dominates. Keep calldata small"],
          ["Sequencer downtime", "Check Chainlink's sequencer uptime feed before using prices"],
          ["Precompiles / opcodes", "Mostly equivalent now, but check the EVM version (`PUSH0`, `TSTORE`) per chain"],
          ["Finality", "Soft confirmation in ~seconds from the sequencer, L1 finality later. Withdrawals take ~7 days on optimistic rollups"],
        ] },
        { kind: "h", text: "Same address on every chain" },
        { kind: "p", text: "CREATE2 addresses depend on deployer, salt and init code, not on nonce. Deploying through the canonical CREATE2 factory (`0x4e59b44847b379578588920cA78FbF26c0B4956C`, available on almost every chain) with the same salt and bytecode yields the **same address everywhere**. Users and integrators love this. Forge does it for you when you pass a salt:" },
        { kind: "code", snippet: { lang: "solidity", file: "script/DeployEverywhere.s.sol", code: `contract DeployEverywhere is Script {
    bytes32 constant SALT = keccak256("web3-by-building.staking.v1");

    function run() external {
        vm.startBroadcast();
        StakingRewards staking = new StakingRewards{salt: SALT}(vm.envAddress("STAKE"), vm.envAddress("REWARD"), vm.envAddress("SAFE"));
        vm.stopBroadcast();
        console.log("StakingRewards", address(staking));
    }
}` } },
        { kind: "code", snippet: { lang: "bash", file: "terminal", code: `for chain in sepolia base-sepolia arbitrum-sepolia optimism-sepolia; do
  forge script script/DeployEverywhere.s.sol --rpc-url $chain --account dev --sender $DEV --broadcast --verify
done` } },
        { kind: "callout", tone: "warn", title: "Constructor args change the address", text: "Constructor arguments are part of the init code. Different token addresses per chain means different staking addresses. For identical addresses, pass chain-agnostic args (like the same Safe) and set chain-specific config in an `initialize` or setter afterwards." },
      ],
    },
    {
      slug: "monorepo-architecture",
      title: "A production monorepo",
      minutes: 14,
      summary: "Contracts, web app and indexer in one repo, with types flowing from Solidity to React.",
      blocks: [
        { kind: "code", snippet: { lang: "text", file: "tree", code: `capstone/
├── pnpm-workspace.yaml
├── turbo.json
├── packages/
│   ├── contracts/
│   │   ├── src/ test/ script/
│   │   └── deployments.json
│   └── abis/
│       ├── wagmi.config.ts
│       └── src/generated.ts
├── apps/
│   ├── web/
│   └── indexer/
└── .github/workflows/ci.yml` } },
        { kind: "list", ordered: true, items: [
          "`forge build` in `contracts`, then `wagmi generate` in `abis` emits typed ABIs, addresses per chain and hooks.",
          "`web` and `indexer` both import from `@capstone/abis`. One source of truth.",
          "Turborepo caches the pipeline: `contracts#build → abis#generate → web#build, indexer#build`.",
          "CI runs forge tests, typecheck, web build and indexer codegen on every PR, plus `forge snapshot --check` for gas regressions.",
        ] },
        { kind: "code", snippet: { lang: "json", file: "turbo.json", code: `{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": ["out/**", ".next/**", "src/generated.ts"] },
    "test": { "dependsOn": ["^build"] },
    "typecheck": { "dependsOn": ["^build"] }
  }
}` } },
      ],
    },
    {
      slug: "career",
      title: "Portfolio, interviews and getting paid",
      minutes: 16,
      summary: "Your edge is end-to-end delivery. Show it.",
      blocks: [
        { kind: "p", text: "Most Solidity devs can't ship a polished frontend and backend. Most frontend devs can't write and test contracts. You can do both, plus indexing and auth. Position yourself as **the person who ships the whole dApp**: contracts, tests, frontend, indexer and deployment." },
        { kind: "h", text: "A portfolio that converts" },
        { kind: "list", items: [
          "**3 flagship repos** (staking dApp, NFT marketplace, agent wallet), each with a live URL, verified addresses, a test badge, an architecture diagram, a 2-minute Loom and SELF_AUDIT.md.",
          "**README as a case study**: problem, architecture, key decisions and trade-offs, security considerations, what you'd do next.",
          "**Public proof**: one audit-contest submission (Code4rena, Cantina, Sherlock), one merged PR to an ecosystem repo (Foundry, viem, wagmi, OpenZeppelin docs), and a blog post explaining one hard thing you learned.",
          "**Profiles**: GitHub pinned repos, a short site linking everything, and freelance profiles that lead with outcomes ('shipped a staking dApp with an indexer and 100% tested contracts') rather than tool lists.",
        ] },
        { kind: "h", text: "The system-design interview" },
        { kind: "p", text: "Expect: 'Design a staking platform' or 'Design an NFT marketplace.' Structure your answer: on-chain vs off-chain split → contracts and their roles/permissions → key flows (sequence of txs and signatures) → indexing and API → frontend states → security (reentrancy, oracles, MEV, keys) → upgrades and governance → monitoring and incidents. Every module of this course is one slice of that answer." },
        { kind: "callout", tone: "tip", title: "Use Claude as your interviewer", text: "Paste a module's interview questions and ask Claude to grill you with follow-ups and score your answers. Paste your contracts and ask for an audit-style review. Then verify every claim it makes with a test." },
      ],
    },
  ],
  lab: {
    title: "Capstone: launch it for real",
    intro: "Bring the staking contracts, dApp and indexer from earlier modules into one monorepo, deploy deterministically to two testnets, harden ownership, set up monitoring, and publish the case study. This is your portfolio centrepiece.",
    repo: "web3-learning/capstone",
    steps: [
      {
        title: "Create the monorepo",
        body: ["Move the Foundry project into `packages/contracts`, the Next.js app into `apps/web` and Ponder into `apps/indexer`."],
        snippets: [{ lang: "bash", file: "terminal", code: `mkdir capstone && cd capstone && git init
pnpm init
printf 'packages:\\n  - "apps/*"\\n  - "packages/*"\\n' > pnpm-workspace.yaml
pnpm add -Dw turbo
mkdir -p apps packages` }],
      },
      {
        title: "Shared ABI package",
        body: ["Point `@wagmi/cli`'s foundry plugin at `../contracts` and include deployments for both chains. Export everything from the package root, then import `@capstone/abis` in web and indexer."],
        snippets: [{ lang: "json", file: "packages/abis/package.json", code: `{
  "name": "@capstone/abis",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/generated.ts" },
  "scripts": { "build": "wagmi generate" }
}` }],
      },
      {
        title: "Deterministic deploy to two chains",
        body: ["Use the CREATE2 script from lesson 2 with chain-agnostic constructor args. Add `base_sepolia` to `[rpc_endpoints]` and `[etherscan]` in foundry.toml, then deploy to Sepolia and Base Sepolia."],
        expect: "The same contract address on both chains, verified on both explorers.",
      },
      {
        title: "Harden ownership",
        body: ["Create a Safe on Sepolia (app.safe.global) with 2 owners (two of your wallets). Transfer ownership of every Ownable contract to it, then prove you can still administer through the Safe UI."],
        snippets: [{ lang: "bash", file: "terminal", code: `cast send $STAKING "transferOwnership(address)" $SAFE --account dev --rpc-url sepolia
cast call $STAKING "owner()(address)" --rpc-url sepolia` }],
        expect: "`owner()` returns the Safe address. A `notifyRewardAmount` executed via the Safe UI succeeds.",
      },
      {
        title: "Monitoring and alerts",
        body: ["Add Tenderly alerts on your staking contract for `RewardAdded`, `OwnershipTransferred` and any failed transaction, delivered to email or Telegram. Alternatively, add a Ponder handler that POSTs to a webhook for large withdrawals."],
      },
      {
        title: "CI for the whole repo",
        body: ["One workflow: install Foundry and pnpm, then `turbo run build test typecheck`. Add the forge test summary and coverage badge to the README."],
        snippets: [{ lang: "yaml", file: ".github/workflows/ci.yml", code: `name: ci
on: [push, pull_request]
jobs:
  all:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { submodules: recursive }
      - uses: foundry-rs/foundry-toolchain@v1
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm turbo run build test typecheck
        env:
          FOUNDRY_PROFILE: ci` }],
      },
      {
        title: "Write the case study README",
        body: ["Sections: one-line pitch, live links and addresses, architecture diagram, key flows, security considerations (link SELF_AUDIT.md), testing approach with numbers, what you'd do with more time. Record a 3-minute Loom walking through a real deposit → index → dashboard flow."],
      },
      {
        title: "Go public",
        body: ["Pin the repo, post a short thread explaining one hard problem you solved (e.g. the reward accumulator or reorg-safe indexing), submit one audit-contest finding or a write-up of a past contest, and send your first 5 proposals or applications using the case study as the lead."],
        expect: "A public URL you're proud to send to anyone.",
      },
    ],
    challenges: [
      "Add a TimelockController between the Safe and the staking contract and run one parameter change through the full propose → wait → execute flow.",
      "Deploy the indexer to a hosted platform with Postgres and point the production web app at it.",
      "Run a 1-week 'guarded launch' on testnet with friends: deposit caps, monitoring, and a written post-mortem of anything that broke.",
      "Do a mock system-design interview with a peer or Claude: 'Design a cross-chain staking product'. Record it and review yourself.",
    ],
  },
  exam: [
    { q: "Right after deploying a production contract, what should happen to ownership?", options: ["Keep it on the deployer EOA", "Transfer it to a multisig (ideally behind a timelock)", "Renounce it immediately, always", "Give it to the frontend server"], answer: 1, why: "A single EOA is a single point of failure. A Safe plus a timelock distributes trust and gives users time to react." },
    { q: "Why does CREATE2 allow the same address on multiple chains?", options: ["Chains share state", "The address depends on deployer, salt and init code, not the account nonce", "Explorers alias them", "It uses the same private key"], answer: 1, why: "With the same factory, salt and bytecode (including constructor args), the derived address is identical everywhere." },
    { q: "On Arbitrum, what does `block.number` return?", options: ["The L2 block number", "An approximation of the L1 block number", "Always 0", "The batch number"], answer: 1, why: "Arbitrum returns an L1-ish block number. Use timestamps for time-based logic on L2s." },
    { q: "What usually dominates transaction cost on an optimistic rollup?", options: ["EVM execution", "L1 data posting for calldata", "Storage reads", "Event topics"], answer: 1, why: "Posting data to L1 (as blobs) is the main cost component, so minimizing calldata helps most." },
    { q: "What's the purpose of a guarded launch?", options: ["Marketing", "Limit damage while the contract proves itself, using deposit caps and monitoring", "Avoid audits", "Lower gas"], answer: 1, why: "Caps and close monitoring bound the losses from undiscovered bugs during the riskiest period." },
    { q: "In a monorepo, why generate ABIs into a shared package?", options: ["Smaller bundles", "One source of truth: web and indexer get the same typed ABIs and addresses", "Required by Foundry", "Faster RPC"], answer: 1, why: "Codegen from the contracts keeps every consumer in sync and type-checked against the deployed interface." },
    { q: "Which emergency control should a guardian role have?", options: ["Withdraw all funds", "Upgrade without delay", "Pause, without the ability to move funds", "Change the owner"], answer: 2, why: "Least privilege: the guardian can stop the bleeding quickly but cannot become the attacker." },
    { q: "What makes a portfolio repo convincing to a client?", options: ["Many stars", "Live URL, verified addresses, tests and coverage, architecture and security write-up", "A long tool list", "A logo"], answer: 1, why: "Clients buy outcomes and trust. Evidence of shipping, testing and security thinking beats keywords." },
  ],
  interview: [
    { q: "Design a staking platform end to end.", a: "On-chain: a staking contract using the reward-per-token accumulator, ERC-20 stake and reward tokens via SafeERC20, owner as a Safe behind a timelock, a guardian pause, and caps during launch. Rewards are funded by notifyRewardAmount with a solvency check. Tests are unit, fuzz and invariant (fully backed stake, solvent rewards), plus fork tests. Off-chain: a Ponder indexer for Staked, Withdrawn and RewardPaid feeding Postgres for history, leaderboards and APR. A Next.js frontend with wagmi, generated hooks, simulate-then-write, and a live-ticking earned counter. SIWE for personalized features. Monitoring on admin events and large flows. Deterministic deploys via CREATE2 for multi-chain." },
    { q: "What does your launch checklist include?", a: "Full test suite with invariants at high run counts and fork tests, Slither triaged, an external review proportional to value at risk, a deployer key used once, ownership to a multisig, timelocked admin and upgrades, a separate pause guardian, deposit caps for a guarded launch, everything verified with addresses published, alerting on admin and anomalous events, an incident runbook with contacts, and a bug bounty." },
    { q: "Why should someone hire you as a Web3 full-stack developer?", a: "Use your story: years of shipping production web apps (React, Node, SQL, CI, monitoring), now with contracts I write and test to an audit-ready standard, plus the parts most Solidity devs skip: typed frontends with good transaction UX, SIWE auth, and reorg-safe indexers. Then point to the capstone: live URL, verified contracts, invariant tests, self-audit, and a case study." },
    { q: "Tell me about a hard bug or concept you mastered.", a: "Pick one from the course and tell it as a story: the reward accumulator (why naive loops fail, how the per-token index works, the rounding dust in tests), or reorg-safe indexing (idempotent keys, finality before side effects). Include what broke, how you proved the fix with a test, and what you'd monitor in production." },
  ],
  checkpoint: "Capstone monorepo with green CI, contracts at the same address on two testnets owned by a Safe, monitoring live, a case-study README with a Loom, and your first public proposals or applications sent.",
};
