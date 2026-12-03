import type { Module } from "../types";

export const solidityBasics: Module = {
  slug: "solidity-basics",
  phase: "foundations",
  title: "Solidity basics: PiggyBank",
  tagline: "Write a time-locked ETH vault and learn the building blocks every presale, vault and staking contract uses.",
  hours: "4–6 hrs",
  outcomes: [
    "Pick the right type and data location (`storage`, `memory`, `calldata`) and explain the gas impact",
    "Use `msg.sender`, `msg.value`, `block.timestamp`, `immutable` and `constant` correctly",
    "Design events with `indexed` topics that a frontend and indexer can query",
    "Revert with custom errors and decode them in TypeScript",
    "Send ETH safely with `call` and Checks-Effects-Interactions",
    "Deploy to Anvil, time-travel with cast, then ship to Sepolia",
  ],
  lessons: [
    {
      slug: "contract-anatomy",
      title: "Contract anatomy, types and storage",
      minutes: 22,
      summary: "A contract is a class whose fields live on a global database and cost real money to write.",
      blocks: [
        { kind: "p", text: "A Solidity contract looks like a TypeScript class: fields (state variables), a constructor and methods. The difference is that **state variables are persisted on-chain**. Every node stores them forever, and every write costs gas. Once deployed the code is immutable, unless you use a proxy (Module 10)." },
        { kind: "code", snippet: { lang: "solidity", file: "Anatomy.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Anatomy {
    uint256 public constant MAX_SUPPLY = 10_000;
    address public immutable owner;

    uint256 public count;
    bool public paused;
    mapping(address => uint256) public balanceOf;
    address[] public members;

    struct Order {
        address buyer;
        uint96 amount;
        uint64 createdAt;
        Status status;
    }

    enum Status { Open, Filled, Cancelled }

    mapping(uint256 => Order) public orders;

    constructor() {
        owner = msg.sender;
    }
}`, highlight: [5, 6, 10, 13, 14, 15, 16, 17, 18] } },
        { kind: "h", text: "Types you will use daily" },
        { kind: "terms", items: [
          ["uint256", "Unsigned 256-bit integer, the default number type. No floats exist"],
          ["int256", "Signed integer. Rare in app code"],
          ["address", "20 bytes. `.balance`, `.code`, `.call{value: x}(\"\")`"],
          ["bool / bytes32", "Flags, and fixed 32-byte data like hashes and Merkle roots"],
          ["string / bytes", "Dynamic. Expensive to store, prefer events or IPFS"],
          ["mapping(K => V)", "A hash map. Every key exists and returns the zero value. Not iterable"],
          ["T[]", "Dynamic array. Never loop over an unbounded one in a tx"],
          ["struct / enum", "Group fields and model state. Pack small types together"],
        ] },
        { kind: "compare", left: "TypeScript habit", right: "Solidity reality", rows: [
          ["`number` with decimals", "Integers only. Prices use fixed point: 1.5 USDC = `1_500_000` (6 decimals)"],
          ["`undefined` / `null`", "Everything defaults to zero: `0`, `false`, `address(0)`, empty string"],
          ["`Map.keys()`", "Mappings can't be iterated. Track keys in an array or index events off-chain"],
          ["Overflow wraps silently", "Since 0.8, arithmetic reverts on overflow. `unchecked { }` opts out"],
          ["`const` / `readonly`", "`constant` (inlined at compile time) and `immutable` (set once in the constructor, stored in bytecode)"],
        ] },
        { kind: "h", text: "Data locations: where bytes live" },
        { kind: "list", items: [
          "**storage**: persistent 32-byte slots. A fresh non-zero write costs about 22,100 gas, an update ~5,000, a cold read ~2,100.",
          "**memory**: scratch space for one call, cleared afterwards. Cheap, but grows quadratically.",
          "**calldata**: the read-only input bytes. The cheapest option for `external` function parameters like `string calldata`.",
          "**stack**: local value types (`uint256 x`). Up to 16 reachable variables, the origin of the 'stack too deep' error.",
        ] },
        { kind: "callout", tone: "warn", title: "storage vs memory references", text: "`Order storage o = orders[id]; o.status = Status.Filled;` writes to the chain. `Order memory o = orders[id]; o.status = ...` modifies a **copy** and the change is silently lost. This bug ships to production surprisingly often." },
        { kind: "callout", tone: "tip", title: "Storage packing", text: "Variables are packed into 32-byte slots in declaration order. `address` (20) + `uint96` (12) fit one slot. That is why the struct above uses `uint96 amount` and `uint64 createdAt`. Fewer slots means fewer 22k-gas writes." },
      ],
    },
    {
      slug: "functions-and-access",
      title: "Functions, globals and access control",
      minutes: 18,
      summary: "Visibility, mutability, the transaction context, and guarding who may call what.",
      blocks: [
        { kind: "terms", items: [
          ["external", "Callable only from outside. Params can be `calldata`"],
          ["public", "External and internal. Public state vars get a free getter"],
          ["internal", "This contract and children (inheritance)"],
          ["private", "This contract only. Still **readable** by anyone via storage slots"],
          ["view", "Reads state, no writes. Free when called off-chain"],
          ["pure", "Touches no state at all"],
          ["payable", "May receive ETH with the call. Without it, sending value reverts"],
        ] },
        { kind: "callout", tone: "warn", title: "private does not mean secret", text: "Everything on-chain is public. `cast storage <address> <slot>` reads any 'private' variable. Never store passwords, API keys or unrevealed answers in a contract. Use commit-reveal or off-chain storage." },
        { kind: "h", text: "The transaction context" },
        { kind: "terms", items: [
          ["msg.sender", "The immediate caller: an EOA or a contract. Your auth primitive"],
          ["msg.value", "Wei sent with this call"],
          ["block.timestamp", "Seconds since epoch. Fine for hours or days. Proposers can nudge it a few seconds"],
          ["block.number / block.chainid", "Height and chain. Use chainid in signatures"],
          ["tx.origin", "The EOA that started the tx. **Never use it for auth** (phishing via an intermediate contract)"],
        ] },
        { kind: "h", text: "Modifiers and custom errors" },
        { kind: "code", snippet: { lang: "solidity", file: "Owned.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Owned {
    address public owner;

    error NotOwner(address caller);
    error ZeroAddress();

    event OwnershipTransferred(address indexed from, address indexed to);

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner(msg.sender);
        _;
    }

    function transferOwnership(address next) external onlyOwner {
        if (next == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, next);
        owner = next;
    }
}`, highlight: [16, 17, 18, 19, 21] } },
        { kind: "p", text: "`_;` is where the wrapped function body runs. It is a decorator, like an Express middleware calling `next()`. Prefer **custom errors** to `require(cond, \"long string\")`. They are cheaper to deploy and revert with, they carry typed arguments, and viem decodes them into a named error your UI can map to a friendly message. Since Solidity 0.8.27 you can also write `require(cond, NotOwner(msg.sender))`." },
        { kind: "callout", tone: "bridge", title: "Same discipline as API authorization", text: "Every state-changing function needs an explicit answer to 'who may call this?'. Missing access control is the #1 cause of real exploits (OWASP Smart Contract Top 10). In production use OpenZeppelin `Ownable2Step` or `AccessControl` instead of rolling your own." },
      ],
    },
    {
      slug: "events-and-errors",
      title: "Events: your contract's API for the off-chain world",
      minutes: 14,
      summary: "Logs are cheap, queryable and the only way your frontend and indexer learn what happened.",
      blocks: [
        { kind: "p", text: "Contracts can't push notifications or write to your database. They **emit events**, which are stored in the transaction receipt's logs. Logs are not readable by contracts, but they are cheap (~375 gas + 8 gas/byte + 375 per topic) and every node can filter them." },
        { kind: "code", snippet: { lang: "solidity", file: "events.sol", code: `event Deposited(address indexed from, uint256 amount);
event Transfer(address indexed from, address indexed to, uint256 value);

emit Deposited(msg.sender, msg.value);` } },
        { kind: "list", items: [
          "`topic0` = keccak256(\"Deposited(address,uint256)\"): which event this is.",
          "Up to **3 `indexed`** params become topics 1–3. You can filter on them: 'all deposits from 0xabc'.",
          "Non-indexed params are ABI-encoded in `data`. They are cheaper, but you can't filter on them.",
          "Index the things you will query by, such as addresses and ids. Don't index amounts.",
        ] },
        { kind: "code", snippet: { lang: "typescript", file: "watch.ts", code: `const logs = await client.getLogs({
  address: bank,
  event: parseAbiItem("event Deposited(address indexed from, uint256 amount)"),
  args: { from: "0xA11ce0000000000000000000000000000000A11cE" },
  fromBlock: 7_000_000n,
});

const total = logs.reduce((sum, l) => sum + l.args.amount!, 0n);`, highlight: [4] } },
        { kind: "callout", tone: "bridge", title: "Events are your webhooks plus audit log", text: "Treat each event as a domain event in an event-sourced system. Your indexer (Module 7) consumes them to build Postgres tables. Rule of thumb: **every state change a user or dashboard cares about emits an event**." },
        { kind: "h", text: "Decoding errors in the frontend" },
        { kind: "code", snippet: { lang: "typescript", file: "errors.ts", code: `import { BaseError, ContractFunctionRevertedError } from "viem";

try {
  await client.simulateContract({ address: bank, abi, functionName: "withdraw", account });
} catch (err) {
  if (err instanceof BaseError) {
    const revert = err.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName;
      const args = revert.data?.args;
      if (name === "StillLocked") showToast(\`Unlocks at \${new Date(Number(args?.[0]) * 1000).toLocaleString()}\`);
    }
  }
}`, highlight: [7, 9, 11] } },
      ],
    },
    {
      slug: "sending-eth-safely",
      title: "Receiving and sending ETH safely",
      minutes: 16,
      summary: "receive, fallback, call vs transfer, and the ordering rule that prevents the most famous hack.",
      blocks: [
        { kind: "p", text: "A contract can only accept plain ETH (no calldata) if it defines `receive() external payable`. A call with unknown calldata goes to `fallback()`. Without either, the transfer reverts." },
        { kind: "h", text: "Three ways to send, one right answer" },
        { kind: "compare", left: "Method", right: "Verdict", rows: [
          ["`payable(to).transfer(x)`", "Forwards only 2,300 gas and reverts on failure. **Breaks** for smart-contract wallets (Safe, ERC-4337). Avoid"],
          ["`payable(to).send(x)`", "2,300 gas, returns false on failure. Easy to ignore. Avoid"],
          ["`(bool ok, ) = to.call{value: x}(\"\")`", "Forwards all gas, so you must check `ok`. **Use this**, combined with CEI or a reentrancy guard"],
        ] },
        { kind: "h", text: "Checks-Effects-Interactions" },
        { kind: "p", text: "Because `call` hands control (and gas) to the recipient's code, the recipient can call back into you **before your function finishes**. If you have not updated balances yet, it can withdraw again and again. That is reentrancy, the bug behind the 2016 DAO hack (3.6M ETH). Order every function as:" },
        { kind: "list", ordered: true, items: [
          "**Checks**: validate caller, inputs and state (`if (...) revert`).",
          "**Effects**: update your own storage (zero the balance, emit the event).",
          "**Interactions**: only then call external contracts or send ETH.",
        ] },
        { kind: "demo", id: "reentrancy" },
        { kind: "callout", tone: "tip", title: "Pull over push", text: "Don't loop over users sending ETH. One reverting recipient blocks everyone (a denial of service). Record what each user is owed and let them `claim()` it themselves. You will use this pattern for refunds, rewards and vesting." },
      ],
    },
  ],
  lab: {
    title: "Build PiggyBank, a time-locked vault",
    intro: "Anyone can deposit ETH. Only the owner can withdraw, and only after the unlock time. You write it piece by piece, run it on a local Anvil chain with time travel, then deploy to Sepolia. About 3 hours.",
    repo: "web3-learning/02-piggybank",
    steps: [
      {
        title: "Scaffold the project",
        body: ["Create a clean Foundry project. Pin a compiler version in `foundry.toml` so builds are reproducible."],
        snippets: [
          { lang: "bash", file: "terminal", code: `forge init piggybank && cd piggybank
rm src/Counter.sol test/Counter.t.sol script/Counter.s.sol` },
          { lang: "toml", file: "foundry.toml", code: `[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc_version = "0.8.28"
optimizer = true
optimizer_runs = 200` },
        ],
      },
      {
        title: "State, events and errors",
        body: ["`owner` and `unlockTime` never change after deploy, so make them `immutable`. They are baked into bytecode: reading them costs ~3 gas instead of ~2,100 for a cold `SLOAD`. Index `from` on `Deposited` so a UI can ask 'my deposits'."],
        snippets: [{ lang: "solidity", file: "src/PiggyBank.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PiggyBank {
    address public immutable owner;
    uint256 public immutable unlockTime;

    event Deposited(address indexed from, uint256 amount);
    event Withdrawn(uint256 amount);

    error NotOwner();
    error StillLocked(uint256 unlockTime);
    error TransferFailed();
    error ZeroDeposit();
}` }],
      },
      {
        title: "Constructor",
        body: ["The deployer becomes the owner. The lock is relative to the deploy time, so the same bytecode works on any chain."],
        snippets: [{ lang: "solidity", file: "src/PiggyBank.sol", code: `    constructor(uint256 lockSeconds) {
        owner = msg.sender;
        unlockTime = block.timestamp + lockSeconds;
    }` }],
      },
      {
        title: "Accept deposits with receive()",
        body: ["Plain ETH transfers hit `receive()`. Reject zero-value calls so your event stream stays meaningful."],
        snippets: [{ lang: "solidity", file: "src/PiggyBank.sol", code: `    receive() external payable {
        if (msg.value == 0) revert ZeroDeposit();
        emit Deposited(msg.sender, msg.value);
    }` }],
      },
      {
        title: "Withdraw with Checks-Effects-Interactions",
        body: ["Checks first, then the event (our only 'effect', since the balance is the contract's own ETH), then the external call. Check the return value of `call`."],
        snippets: [{ lang: "solidity", file: "src/PiggyBank.sol", code: `    function withdraw() external {
        if (msg.sender != owner) revert NotOwner();
        if (block.timestamp < unlockTime) revert StillLocked(unlockTime);

        uint256 amount = address(this).balance;
        emit Withdrawn(amount);

        (bool ok, ) = owner.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }

    function timeLeft() external view returns (uint256) {
        return block.timestamp >= unlockTime ? 0 : unlockTime - block.timestamp;
    }`, highlight: [2, 3, 6, 8, 9] }, { lang: "bash", file: "terminal", code: `forge build
forge inspect PiggyBank abi
forge inspect PiggyBank storageLayout` }],
        expect: "`storageLayout` is empty: both state variables are immutables, so the contract uses zero storage slots.",
      },
      {
        title: "Run it on Anvil with time travel",
        body: ["Anvil is a local chain with instant blocks and pre-funded accounts. Its account #0 key is public and well known, so it is fine to use locally and **must never hold real funds**. `cast` defaults to `http://127.0.0.1:8545`."],
        snippets: [{ lang: "bash", file: "terminal 1", code: `anvil` }, { lang: "bash", file: "terminal 2", code: `export PK=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
forge create src/PiggyBank.sol:PiggyBank --private-key $PK --broadcast --constructor-args 3600
export BANK=<Deployed to>

cast send $BANK --value 1ether --private-key $PK
cast balance $BANK --ether
cast call $BANK "timeLeft()(uint256)"

cast send $BANK "withdraw()" --private-key $PK

cast rpc evm_increaseTime 3601 && cast rpc evm_mine
cast send $BANK "withdraw()" --private-key $PK
cast balance $BANK --ether` }],
        expect: "The first withdraw fails with `custom error StillLocked(uint256)`. After time travel it succeeds and the balance is `0`.",
      },
      {
        title: "Decode the revert in TypeScript",
        body: ["Wire the error-decoding pattern from lesson 3 into a script that tries to withdraw early and prints a human message. Export the ABI with `forge inspect` so viem infers every type."],
        snippets: [{ lang: "bash", file: "terminal", code: `npm init -y && npm pkg set type=module && npm i viem
mkdir -p scripts && forge inspect PiggyBank abi --json > scripts/abi.json` }, { lang: "typescript", file: "scripts/try-withdraw.ts", code: `import { createPublicClient, http, BaseError, ContractFunctionRevertedError, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { anvil } from "viem/chains";
import abi from "./abi.json" with { type: "json" };

const client = createPublicClient({ chain: anvil, transport: http() });
const account = privateKeyToAccount(process.env.PK as \`0x\${string}\`);

try {
  await client.simulateContract({ address: process.env.BANK as Address, abi, functionName: "withdraw", account });
  console.log("withdraw would succeed");
} catch (err) {
  const revert = err instanceof BaseError ? err.walk((e) => e instanceof ContractFunctionRevertedError) : null;
  if (revert instanceof ContractFunctionRevertedError && revert.data?.errorName === "StillLocked") {
    const at = Number(revert.data.args?.[0]) * 1000;
    console.log(\`Locked until \${new Date(at).toISOString()}\`);
  } else throw err;
}` }],
        expect: "`node scripts/try-withdraw.ts` right after a fresh deploy prints `Locked until …`.",
      },
      {
        title: "Ship to Sepolia",
        body: ["Same command, real network, your keystore account. Deposit from MetaMask by sending ETH straight to the contract address. It hits `receive()`."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge create src/PiggyBank.sol:PiggyBank \\
  --rpc-url $SEPOLIA_RPC_URL --account dev --broadcast --verify \\
  --constructor-args 600` }],
        expect: "A verified PiggyBank on Sepolia. After 10 minutes, withdraw via the Etherscan **Write Contract** tab while connected with MetaMask.",
      },
    ],
    challenges: [
      "Track per-depositor totals in `mapping(address => uint256) public deposited`. What does each new depositor cost in gas, and why?",
      "Add `extendLock(uint256 extraSeconds)` for the owner. You can't modify an immutable, so what must change?",
      "Make it a multi-user vault: each user withdraws only their own deposit after their own unlock time. Apply CEI and pull-payments.",
      "Add `fallback()` that reverts with a custom error, then send calldata to the contract and observe the difference from `receive()`.",
    ],
  },
  exam: [
    { q: "Which data location is cheapest for a `string` parameter of an `external` function?", options: ["storage", "memory", "calldata", "stack"], answer: 2, why: "calldata is read-only and avoids copying input into memory, so it is the cheapest option for external params." },
    { q: "Why make `owner` and `unlockTime` immutable?", options: ["So the owner can change them", "They are embedded in bytecode: reads cost ~3 gas instead of a ~2,100 gas cold SLOAD", "Immutable variables are private", "Solidity requires it for addresses"], answer: 1, why: "Immutables are assigned once in the constructor and stored in the deployed bytecode, not in storage slots." },
    { q: "`Order memory o = orders[id]; o.status = Status.Filled;` What happens on-chain?", options: ["orders[id] is updated", "Nothing: a memory copy was modified", "Compilation error", "It reverts"], answer: 1, why: "memory creates a copy. To modify state you need a `storage` reference." },
    { q: "What is the recommended way to send ETH from a contract in 2026?", options: ["transfer()", "send()", "call{value: x}(\"\") with the result checked", "selfdestruct"], answer: 2, why: "transfer and send forward only 2,300 gas, which breaks smart-contract wallets. Use call, check `ok`, and protect with CEI or a guard." },
    { q: "How many parameters of an event can be `indexed`?", options: ["1", "3", "4", "Unlimited"], answer: 1, why: "A log has up to 4 topics. topic0 is the event signature, leaving 3 for indexed params (anonymous events can use 4)." },
    { q: "Why must you never use `tx.origin` for authorization?", options: ["It is deprecated", "A malicious contract the owner interacts with can call you, and tx.origin will still be the owner", "It costs too much gas", "It is always address(0)"], answer: 1, why: "tx.origin is the EOA that started the whole call chain. Any intermediate contract can impersonate them. Use msg.sender." },
    { q: "In Checks-Effects-Interactions, when do you update balances?", options: ["After sending ETH", "Before any external call", "In a separate transaction", "It does not matter"], answer: 1, why: "Effects come before interactions so a reentrant call sees the updated state and cannot withdraw twice." },
    { q: "A `private` state variable holds a password. Who can read it?", options: ["Only the contract", "Only the owner", "Anyone, by reading the storage slot", "Nobody"], answer: 2, why: "All on-chain data is public. private only restricts access from other contracts at the language level." },
  ],
  interview: [
    { q: "Explain storage, memory and calldata.", a: "storage is persistent contract state in 32-byte slots and the expensive one: a fresh write costs about 22k gas, a cold read about 2.1k. memory is a temporary byte array for the duration of a call. calldata is the read-only transaction input and the cheapest for external params. Assigning a storage struct to a memory variable copies it, so edits to the copy don't persist. You need a storage reference for that." },
    { q: "Why custom errors over require strings?", a: "Custom errors are identified by a 4-byte selector instead of storing a string in bytecode, so deployment and reverts are cheaper. They carry typed arguments like `StillLocked(unlockTime)`, and clients such as viem decode them into named errors that a UI can map to user-friendly messages. Since 0.8.27 they work directly inside `require` too." },
    { q: "How do you safely send ETH from a contract?", a: "Use `call{value: amount}(\"\")` and check the returned bool, because transfer and send forward only 2,300 gas and break for smart-contract wallets. Because call hands over control, apply Checks-Effects-Interactions (update state before the call) and add a reentrancy guard when state is complex. Prefer pull payments, where users claim what they are owed, over looping pushes, so one failing recipient can't block everyone." },
    { q: "What are events for, and what should you index?", a: "Events write logs into the receipt. They are cheap, can't be read by contracts, but are filterable by every node. They are how frontends react and how indexers build databases. Index up to three fields you will filter by, typically addresses and ids. Leave amounts and strings unindexed since they are cheaper in data and nobody filters by exact amount." },
  ],
  checkpoint: "PiggyBank runs on Anvil with time travel, is verified on Sepolia, and your script decodes `StillLocked` into a readable date.",
};
