import type { Module } from "../types";

export const foundations: Module = {
  slug: "how-ethereum-works",
  phase: "foundations",
  title: "How Ethereum actually works",
  tagline: "Blocks, keys, transactions and gas, explained against the Web2 systems you already know. Then your first contract goes live on Sepolia.",
  hours: "4–5 hrs",
  outcomes: [
    "Explain why a blockchain is tamper-evident, using hashes and links, not buzzwords",
    "Derive an Ethereum address from a private key and verify a signature with viem",
    "Read any transaction: nonce, value, calldata, gas used, logs",
    "Calculate an EIP-1559 fee and explain where every wei goes",
    "Use `cast` and JSON-RPC to query a live chain from your terminal",
    "Deploy and call a contract on Sepolia, then read it from a TypeScript script",
  ],
  lessons: [
    {
      slug: "blocks-and-hashes",
      title: "Blocks, hashes and consensus",
      minutes: 18,
      summary: "A blockchain is a replicated, append-only log whose entries are hash-linked. Break one and see why.",
      blocks: [
        { kind: "p", text: "Forget the hype for a moment. As a backend developer you already know the pieces. Ethereum is a **state machine** (a big key-value store of balances, code and storage), plus an **append-only log of transactions** that move it from one state to the next. Thousands of nodes replay the same log and must all reach the same state." },
        {
          kind: "compare",
          left: "Web2 you know",
          right: "Ethereum equivalent",
          rows: [
            ["Postgres primary + read replicas", "~10k nodes, each holding the full state, with no primary"],
            ["Write-ahead log / event sourcing", "The chain of blocks: ordered transactions that rebuild state"],
            ["Git commit hashes", "Each block header includes the parent block's hash"],
            ["Leader election (Raft)", "Proof of stake: a random validator proposes each 12s slot"],
            ["A deploy you can roll back", "Finalized blocks: practically irreversible after ~13 minutes"],
          ],
        },
        { kind: "h", text: "Hashing: the tamper alarm" },
        { kind: "p", text: "A hash function maps any input to a fixed-size fingerprint. Three properties matter. It is **deterministic** (same input, same output). It is **one-way** (you cannot recover the input). It is **collision-resistant** (finding two inputs with the same hash is infeasible). Change one character and about half the output bits flip. That is the avalanche effect." },
        { kind: "p", text: "Bitcoin uses SHA-256. Ethereum uses **Keccak-256** everywhere: addresses, function selectors, event topics, storage slot positions and block hashes. You will type `keccak256` hundreds of times in this course." },
        { kind: "demo", id: "chain" },
        { kind: "p", text: "In the demo, change the data in block 1. Its hash changes, so block 2's stored `prev` no longer matches, and the break ripples down the chain. To rewrite history an attacker would have to redo every later block faster than the honest network. Under proof of work that means out-mining it. Under proof of stake it means controlling a large share of staked ETH and accepting slashing." },
        { kind: "h", text: "Consensus on Ethereum today" },
        { kind: "list", items: [
          "Time is cut into **slots** of 12 seconds. 32 slots make an **epoch** (6.4 minutes).",
          "For each slot a validator (a node that locked 32 ETH) is chosen pseudo-randomly to **propose** a block. Committees of other validators **attest** that it is valid.",
          "After two epochs with enough attestations a block is **finalized**. Reverting it would require burning at least a third of all staked ETH.",
          "Validators who sign two conflicting blocks are **slashed**: part of their stake is destroyed and they are ejected.",
        ] },
        { kind: "callout", tone: "bridge", title: "Confirmations are your new eventual consistency", text: "In a dApp backend you never treat a just-mined block as final. Short reorgs (the last block or two being replaced) happen. Indexers and payment flows wait for N confirmations or for the `finalized` block tag. You will build that in Module 7." },
        { kind: "terms", items: [
          ["Node / client", "Software holding the chain: an execution client (Geth, Nethermind, Reth) plus a consensus client (Lighthouse, Prysm)"],
          ["Block header", "parentHash, stateRoot, transactionsRoot, receiptsRoot, number, timestamp, baseFeePerGas…"],
          ["State root", "A Merkle-Patricia trie root committing to every account's state"],
          ["Reorg", "The canonical chain tip switches to a different branch, dropping recent blocks"],
        ] },
      ],
    },
    {
      slug: "accounts-keys-signatures",
      title: "Accounts, keys and signatures",
      minutes: 20,
      summary: "Your identity is a 32-byte number. Learn exactly how it becomes an address, and how a signature proves you own it.",
      blocks: [
        { kind: "p", text: "There are two account types, and both have an address, an ETH balance and a nonce. An **EOA** (externally owned account) is controlled by a private key and is what MetaMask manages. A **contract account** has code and storage, has no private key, and only runs when a transaction or another contract calls it." },
        { kind: "h", text: "From private key to address" },
        { kind: "list", ordered: true, items: [
          "**Private key**: 32 random bytes. That is the entire secret.",
          "**Public key**: the private key multiplied by the secp256k1 curve generator point. This step is one-way. 64 bytes (x, y).",
          "**Address**: `keccak256(publicKey)` and keep the last 20 bytes. Show it as 40 hex characters with the `0x` prefix.",
          "**Checksum (EIP-55)**: mixed upper/lower case derived from the hash, so a typo is detected.",
        ] },
        { kind: "code", snippet: { lang: "typescript", file: "keys.ts", code: `import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { verifyMessage } from "viem";

const privateKey = generatePrivateKey();
const account = privateKeyToAccount(privateKey);

console.log({ privateKey, address: account.address });

const signature = await account.signMessage({ message: "gm from a full-stack dev" });

const valid = await verifyMessage({
  address: account.address,
  message: "gm from a full-stack dev",
  signature,
});

console.log({ signature, valid });`, highlight: [4, 5, 9, 11] } },
        { kind: "p", text: "Run it with `node keys.ts` (Node 22.18+ strips TypeScript types natively) after `npm i viem`. The 65-byte signature is `r`, `s` and `v`. From the message and signature anyone can **recover** the signer's address (that is `ecrecover` in Solidity) without ever seeing the private key." },
        { kind: "callout", tone: "bridge", title: "Signatures replace sessions and API keys", text: "In Web2 the server stores a password hash and issues a session. In Web3 the user signs a challenge and you recover their address. No password table exists. That is Sign-In with Ethereum (EIP-4361), which you implement in Module 7. Signed messages also power gasless approvals (EIP-2612 permit) and off-chain NFT listings." },
        { kind: "h", text: "Seed phrases and derivation" },
        { kind: "p", text: "Wallets don't store random keys one by one. A 12 or 24-word **BIP-39 mnemonic** encodes a seed. **BIP-32/44** derive many keys from it along a path. Ethereum's default is `m/44'/60'/0'/0/0`, then `/1`, `/2`… for further accounts. Same words, same accounts, in any wallet." },
        { kind: "callout", tone: "warn", title: "There is no password reset", text: "Lose the key and the funds are gone. Leak it and they are gone too: bots sweep exposed keys within seconds. Rules for this course: a **dedicated dev wallet** that never holds real money, keys in Foundry's encrypted keystore (never in `.env` files committed to git), and hardware wallets or multisigs for anything real." },
        { kind: "terms", items: [
          ["secp256k1", "The elliptic curve used by Bitcoin and Ethereum for keys and signatures"],
          ["ECDSA", "The signature scheme: produces (r, s, v)"],
          ["ecrecover", "EVM precompile that returns the signer address from a hash and signature"],
          ["EIP-191 / EIP-712", "Prefixed message signing, and structured typed-data signing"],
        ] },
      ],
    },
    {
      slug: "transactions-and-gas",
      title: "Transactions, calldata and gas",
      minutes: 22,
      summary: "Every state change is a signed transaction. Decode its fields, its calldata and the fee formula.",
      blocks: [
        { kind: "p", text: "A transaction is a signed message from an EOA. Its EIP-1559 (type 2) fields:" },
        { kind: "terms", items: [
          ["nonce", "Per-sender counter. Orders your txs and stops replay of the same tx"],
          ["to", "Recipient EOA or contract. Empty means contract creation"],
          ["value", "Wei to transfer (1 ETH = 10^18 wei)"],
          ["data", "Calldata: which function to call and its ABI-encoded arguments"],
          ["gas (limit)", "The max gas you allow. Unused gas is not charged"],
          ["maxFeePerGas / maxPriorityFeePerGas", "Your fee cap and the tip to the validator"],
          ["chainId", "1 mainnet, 11155111 Sepolia. Stops cross-chain replay"],
          ["v, r, s", "The signature, from which the sender is recovered"],
        ] },
        { kind: "h", text: "Calldata and the ABI" },
        { kind: "p", text: "To call `transfer(address,uint256)` the wallet puts a **4-byte selector** in `data`: the first 4 bytes of the keccak256 of the signature. After it come the arguments, each padded to 32 bytes. Events work the same way. `topic0` is the full keccak256 of the event signature. Try it:" },
        { kind: "demo", id: "abi" },
        { kind: "h", text: "Lifecycle of a transaction" },
        { kind: "list", ordered: true, items: [
          "The dApp builds the request. The wallet **simulates** it (`eth_estimateGas`) and shows the user a prompt.",
          "The wallet **signs** locally and sends the raw tx to an RPC node with `eth_sendRawTransaction`. You get a hash immediately.",
          "The tx sits in the **mempool**, public and visible to MEV bots.",
          "A proposer includes it in a block. The **receipt** now has `status` (1 success, 0 revert), `gasUsed` and `logs`.",
          "More blocks pile on (confirmations), and after ~2 epochs the block is **finalized**.",
        ] },
        { kind: "callout", tone: "key", title: "Reverted transactions still cost gas", text: "If execution reverts, all state changes are undone, but the gas burned up to that point is still paid. A tx that never gets mined (fee too low) costs nothing. To replace a stuck tx, send a new one with the **same nonce** and higher fees." },
        { kind: "h", text: "Gas: metering computation" },
        { kind: "p", text: "Every EVM opcode has a gas cost. `ADD` costs 3. Writing a fresh storage slot (`SSTORE` zero→non-zero) costs ~22,100. A plain ETH transfer costs exactly 21,000. Metering stops infinite loops and prices scarce block space. Since EIP-1559: **fee = gasUsed × (baseFee + priorityFee)**. The protocol sets the base fee from demand and **burns** it. The tip goes to the proposer." },
        { kind: "demo", id: "gas" },
        { kind: "callout", tone: "bridge", title: "Reads are free, writes are paid", text: "`eth_call` executes a function on one node without a transaction: free, instant and not persisted. This is your GET. A transaction is your POST: it costs gas, takes ~12s and needs a signature. Design UIs around this, with optimistic UI, pending states and receipt polling." },
      ],
    },
    {
      slug: "networks-rpc-l2s",
      title: "RPC, networks and Layer 2s",
      minutes: 16,
      summary: "How your app actually talks to the chain, which network to deploy to, and why rollups exist.",
      blocks: [
        { kind: "p", text: "Nodes expose a **JSON-RPC** API over HTTP and WebSocket. Every library (viem, ethers, wagmi) is a typed wrapper around it. You can call it with curl:" },
        { kind: "code", snippet: { lang: "bash", file: "terminal", code: `curl -s -X POST $SEPOLIA_RPC_URL \\
  -H "content-type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}'

cast block-number --rpc-url $SEPOLIA_RPC_URL
cast balance vitalik.eth --ether --rpc-url https://eth.llamarpc.com` } },
        { kind: "terms", items: [
          ["eth_call", "Simulate a call and return data. Read-only"],
          ["eth_estimateGas", "How much gas would this tx use?"],
          ["eth_sendRawTransaction", "Broadcast a signed tx"],
          ["eth_getTransactionReceipt", "Status, gasUsed, logs"],
          ["eth_getLogs", "Query events by address, topics and block range: the backbone of indexing"],
          ["eth_subscribe", "WebSocket push for newHeads and logs"],
        ] },
        { kind: "h", text: "Choosing a network" },
        { kind: "compare", left: "Network", right: "Use it for", rows: [
          ["Anvil (local, chainId 31337)", "Instant blocks, 10 funded accounts, mainnet forking. Day-to-day dev"],
          ["Sepolia (11155111)", "The public testnet. Free ETH from faucets. Demos for clients"],
          ["Ethereum mainnet (1)", "Maximum security and liquidity. Expensive"],
          ["Base (8453), Arbitrum (42161), OP (10)", "Rollups: same Solidity, cents per tx. Where most new apps launch"],
          ["Base Sepolia (84532) etc.", "L2 testnets for the same flow"],
        ] },
        { kind: "h", text: "Rollups in one paragraph" },
        { kind: "p", text: "A rollup executes transactions off Ethereum, then posts the compressed transaction data (as **blobs**, since EIP-4844) and a state commitment back to L1. **Optimistic rollups** (Arbitrum, OP Stack chains like Base) assume batches are valid and allow ~7 days for fraud proofs, so withdrawals to L1 take a week. **ZK rollups** (zkSync, Scroll, Linea) post validity proofs, so they settle faster but proving is complex. For you as an app dev the code barely changes: a different chainId and RPC URL." },
        { kind: "demo", id: "units" },
        { kind: "callout", tone: "tip", title: "Use a real RPC provider", text: "Public RPCs are rate-limited and flaky. Create a free Alchemy, Infura or QuickNode app, copy the Sepolia HTTPS URL, and keep it in an environment variable. Use separate keys for frontend (domain-restricted) and backend." },
      ],
    },
  ],
  lab: {
    title: "Tooling and your first live contract",
    intro: "About 2 hours. You install Foundry, create a safe dev wallet, explore Sepolia from the terminal, deploy `HelloChain`, and read it from a TypeScript script. You finish with the exact toolchain used for the rest of the course.",
    repo: "web3-learning/01-hello-chain",
    steps: [
      {
        title: "Install Foundry",
        body: ["Foundry is the Rust-based Solidity toolkit: `forge` (build/test/deploy), `cast` (talk to chains), `anvil` (local node) and `chisel` (Solidity REPL). It is the industry default in 2026."],
        snippets: [{ lang: "bash", file: "terminal", code: `curl -L https://foundry.paradigm.xyz | bash
source ~/.bashrc
foundryup
forge --version && cast --version && anvil --version` }],
        expect: "Three version strings print. If `foundryup` is not found, open a new terminal.",
      },
      {
        title: "Create an encrypted dev wallet",
        body: ["Generate a fresh key and import it into Foundry's encrypted keystore. You will sign with `--account dev` and type a password, and the key never touches a `.env` file.", "Also install MetaMask in a separate browser profile, import the same private key there, and enable **Show test networks**."],
        snippets: [{ lang: "bash", file: "terminal", code: `cast wallet new
cast wallet import dev --interactive
cast wallet list
cast wallet address --account dev` }],
        expect: "`cast wallet list` shows `dev (Local)` and you can print its address.",
      },
      {
        title: "Get an RPC URL and Sepolia ETH",
        body: ["Create a free Alchemy or Infura app for **Ethereum Sepolia** and export the URL. Fund your dev address from the Google Cloud Web3 faucet, or a PoW faucet as fallback. 0.05 ETH lasts weeks."],
        snippets: [{ lang: "bash", file: "~/.bashrc", code: `export SEPOLIA_RPC_URL="https://eth-sepolia.g.alchemy.com/v2/<key>"
export ETHERSCAN_API_KEY="<key from etherscan.io/myapikey>"
export DEV=$(cast wallet address --account dev)` }, { lang: "bash", file: "terminal", code: `source ~/.bashrc
cast balance $DEV --ether --rpc-url $SEPOLIA_RPC_URL
cast nonce $DEV --rpc-url $SEPOLIA_RPC_URL` }],
        expect: "A non-zero balance like `0.05`, and a nonce of 0.",
      },
      {
        title: "Explore the chain with cast",
        body: ["Before writing code, read real data. Pick any recent transaction from sepolia.etherscan.io and decode it from the terminal. This is the skill you will use daily when debugging."],
        snippets: [{ lang: "bash", file: "terminal", code: `cast block latest --rpc-url $SEPOLIA_RPC_URL
cast tx <txHash> --rpc-url $SEPOLIA_RPC_URL
cast receipt <txHash> --rpc-url $SEPOLIA_RPC_URL
cast sig "transfer(address,uint256)"
cast 4byte 0xa9059cbb
cast calldata "transfer(address,uint256)" 0x000000000000000000000000000000000000dEaD 1000000000000000000
cast to-wei 0.05 && cast from-wei 50000000000000000` }],
        expect: "`cast sig` prints `0xa9059cbb`, and `cast 4byte` maps it back to `transfer(address,uint256)`.",
      },
      {
        title: "Write HelloChain",
        body: ["Create a Foundry project and replace the sample contract. Type it out; don't paste. Notice the event: every state change you care about off-chain should emit one."],
        snippets: [
          { lang: "bash", file: "terminal", code: `forge init hello-chain && cd hello-chain
rm src/Counter.sol test/Counter.t.sol script/Counter.s.sol` },
          { lang: "solidity", file: "src/HelloChain.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract HelloChain {
    string public message;
    uint256 public updates;

    event MessageChanged(address indexed by, string message);

    constructor(string memory initial) {
        message = initial;
    }

    function setMessage(string calldata next) external {
        message = next;
        updates += 1;
        emit MessageChanged(msg.sender, next);
    }
}`, highlight: [8, 17] },
          { lang: "bash", file: "terminal", code: `forge build` },
        ],
        expect: "`Compiler run successful`. The ABI is in `out/HelloChain.sol/HelloChain.json`.",
      },
      {
        title: "Deploy and verify on Sepolia",
        body: ["`forge create` deploys one contract. Since Foundry 1.0 it is a dry run unless you pass `--broadcast`. `--verify` uploads the source to Etherscan so anyone can read it."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge create src/HelloChain.sol:HelloChain \\
  --rpc-url $SEPOLIA_RPC_URL \\
  --account dev \\
  --broadcast \\
  --verify \\
  --constructor-args "Selam from Addis"

export HELLO=<Deployed to: address>` }],
        expect: "`Deployed to: 0x…` and a green **Contract Source Code Verified** on Etherscan.",
      },
      {
        title: "Call it from the terminal",
        body: ["`cast call` is an `eth_call` (free read). `cast send` signs and broadcasts a transaction. Then decode your own transaction's logs."],
        snippets: [{ lang: "bash", file: "terminal", code: `cast call $HELLO "message()(string)" --rpc-url $SEPOLIA_RPC_URL
cast send $HELLO "setMessage(string)" "gm web3" --account dev --rpc-url $SEPOLIA_RPC_URL
cast call $HELLO "updates()(uint256)" --rpc-url $SEPOLIA_RPC_URL
cast logs --address $HELLO "MessageChanged(address indexed,string)" --from-block 0 --rpc-url $SEPOLIA_RPC_URL` }],
        expect: "The receipt shows `status 1 (success)`, and `updates` returns `1`.",
      },
      {
        title: "Read it from TypeScript with viem",
        body: ["This is where your Web2 skills plug in. A plain Node script reads state and subscribes to events. `parseAbi` gives you full type inference from human-readable signatures."],
        snippets: [
          { lang: "bash", file: "terminal", code: `mkdir reader && cd reader && npm init -y && npm pkg set type=module && npm i viem
echo "SEPOLIA_RPC_URL=$SEPOLIA_RPC_URL" > .env
echo "HELLO=$HELLO" >> .env` },
          { lang: "typescript", file: "reader/read.ts", code: `import { createPublicClient, http, parseAbi, type Address } from "viem";
import { sepolia } from "viem/chains";

const client = createPublicClient({ chain: sepolia, transport: http(process.env.SEPOLIA_RPC_URL) });
const address = process.env.HELLO as Address;

const abi = parseAbi([
  "function message() view returns (string)",
  "function updates() view returns (uint256)",
  "event MessageChanged(address indexed by, string message)",
]);

const [message, updates] = await Promise.all([
  client.readContract({ address, abi, functionName: "message" }),
  client.readContract({ address, abi, functionName: "updates" }),
]);
console.log({ message, updates });

const logs = await client.getContractEvents({ address, abi, eventName: "MessageChanged", fromBlock: 0n });
for (const log of logs) console.log(log.blockNumber, log.args.by, log.args.message);

client.watchContractEvent({
  address,
  abi,
  eventName: "MessageChanged",
  onLogs: (logs) => logs.forEach((l) => console.log("live:", l.args.message)),
});`, highlight: [7, 8, 9, 10, 11, 21] },
          { lang: "bash", file: "terminal", code: `node --env-file=.env read.ts` },
        ],
        expect: "Your message and update count print. Send another `setMessage` from the terminal and watch it appear live.",
      },
    ],
    challenges: [
      "Find your deploy transaction on Etherscan and explain each field: nonce, gas limit vs gas used, effective gas price, and why `to` is empty.",
      "Compute your contract's address before deploying: `cast compute-address $DEV --nonce <n>`. Why is it predictable?",
      "Run `anvil`, deploy HelloChain locally with one of its funded keys, and compare the speed with Sepolia.",
      "Extend `read.ts` to print the gas used and fee in ETH for the last 5 `setMessage` transactions.",
    ],
  },
  exam: [
    { q: "You edit the data in block 2 of a 5-block chain. Which blocks become invalid?", options: ["Only block 2", "Blocks 2, 3, 4 and 5", "Only block 3", "None. Hashes ignore data"], answer: 1, why: "Block 2's hash changes, so block 3's stored parent hash no longer matches. That changes block 3's hash, and the break cascades to the tip." },
    { q: "How is an Ethereum address derived?", options: ["SHA-256 of the private key", "Last 20 bytes of keccak256(public key)", "First 20 bytes of the private key", "Random, assigned by the network"], answer: 1, why: "The secp256k1 public key is hashed with keccak256 and the last 20 bytes become the address." },
    { q: "Where does the EIP-1559 base fee go?", options: ["To the validator", "It is burned", "To the Ethereum Foundation", "Refunded to the sender"], answer: 1, why: "The base fee is burned, which removes ETH from supply. Only the priority fee (tip) goes to the block proposer." },
    { q: "A transaction reverts halfway through execution. What happens?", options: ["Nothing is charged", "State changes are undone, but the gas used is still paid", "State changes persist up to the revert", "The tx is retried automatically"], answer: 1, why: "A revert rolls back all state changes from that tx, but the gas consumed until the revert is still charged." },
    { q: "What stops your signed Sepolia transaction from being replayed on mainnet?", options: ["The nonce", "The chainId inside the signed payload", "The gas limit", "The RPC URL"], answer: 1, why: "EIP-155 includes the chainId in the signed data. The nonce prevents replay on the same chain." },
    { q: "What are the first 4 bytes of a contract call's calldata?", options: ["The sender address", "The function selector: keccak256(signature)[0:4]", "The gas price", "The nonce"], answer: 1, why: "The selector identifies which function to run. Arguments follow, each ABI-encoded in 32-byte words." },
    { q: "Which RPC method do you use to read contract state without a transaction?", options: ["eth_sendRawTransaction", "eth_call", "eth_getLogs", "eth_estimateGas"], answer: 1, why: "eth_call executes against a node's state without broadcasting anything. It is free and not persisted." },
    { q: "Why do optimistic rollup withdrawals to L1 take about 7 days?", options: ["Blocks are slower on L2", "A challenge window lets anyone submit a fraud proof", "Validators batch them weekly", "KYC checks"], answer: 1, why: "Optimistic rollups assume batches are valid. The ~7-day window lets anyone prove fraud before the L1 bridge releases funds." },
  ],
  interview: [
    { q: "How is a blockchain tamper-evident?", a: "Each block header contains the hash of its parent, forming a hash-linked chain. Changing any historical transaction changes that block's hash and breaks every later link, so any node detects it. To rewrite history an attacker must rebuild all later blocks and get the network to adopt them. Under proof of stake that means controlling a large fraction of stake and accepting slashing; after finality it would mean burning at least a third of all staked ETH." },
    { q: "What's the difference between an EOA and a contract account?", a: "An EOA is controlled by a private key and can initiate transactions. A contract account has code and storage, no private key, and only executes when called. Both hold ETH and have a nonce. A contract's address comes from the deployer's address and nonce (CREATE) or from deployer, salt and init-code hash (CREATE2). With EIP-7702, EOAs can now also delegate to contract code." },
    { q: "Walk me through what happens when a user clicks 'Deposit' in a dApp.", a: "The frontend builds the call with the ABI (selector plus encoded args) and asks the wallet to send it. The wallet estimates gas, shows the user the fee, signs locally with EIP-1559 fields and the chainId, and broadcasts through an RPC node. The tx enters the mempool, a proposer includes it, and the receipt shows status, gasUsed and logs. The UI shows pending state from the hash, waits for the receipt, then updates from the emitted event or a fresh read. A backend indexer picks up the same event to update the database." },
    { q: "What is gas and why does Ethereum need it?", a: "Gas meters computation and storage per opcode. Because the EVM is Turing-complete, unbounded execution would let anyone stall every node. Charging per step bounds the work and prices block space. Under EIP-1559 the fee is gasUsed × (baseFee + tip). The base fee adjusts per block with demand and is burned; the tip pays the proposer. Users set a gas limit as a safety cap and only pay for gas actually used." },
  ],
  checkpoint: "HelloChain is deployed and verified on Sepolia, `read.ts` prints live events, and you can answer all four interview questions out loud without notes.",
};
