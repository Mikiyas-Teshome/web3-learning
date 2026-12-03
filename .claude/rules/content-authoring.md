# Content authoring

The learner is a full-stack developer (React, Node, SQL) moving into Web3 full-stack work. Write for them.

- **Specific, never vague.** Every concept gets a concrete number, code sample, command or failure mode. "Gas is expensive" is vague. "A fresh SSTORE costs ~22,100 gas" is specific.
- **Bridge from Web2.** Use `callout` with `tone: "bridge"` to map new ideas to things the learner knows (Postgres, sessions, OpenAPI, event sourcing, SRE).
- **Every module has**: 4 lessons, a lab of 6–9 steps with real runnable code and an `expect` line, 4 stretch challenges, an 8-question exam with explanations, 4 interview answers and a checkpoint.
- **Labs build on each other**: PiggyBank → tests → tokens → security → dApp → indexer → staking → NFTs → upgrades → agent wallet → capstone.
- **Code must be current and correct**: Solidity ^0.8.28, Foundry 1.x (`--broadcast` on `forge create`), OpenZeppelin v5, viem 2, wagmi v3 (`useConnection`, `mutate`), Next.js 16 (async request APIs), Ponder 0.18 (`chains`, `ponder:registry`). Verify APIs against the installed package before writing them.
- **Escaping**: code snippets are template literals. Escape `` ` `` as `` \` `` and `${` as `\${`. Escape backslashes in Solidity strings such as `"\\x19\\x01"`.
- **Exams**: 4 options, one unambiguous answer, and a `why` that teaches rather than restating the answer.
- **Inline formatting** in strings: `` `code` ``, `**bold**`, `_italic_`, `[text](url)`.
- Keep the tutorial code itself comment-free where possible, and explain in prose. SPDX lines and tool-required NatSpec (`@custom:storage-location`, `@custom:oz-upgrades-*`) are the exceptions.
