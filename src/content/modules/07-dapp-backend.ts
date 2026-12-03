import type { Module } from "../types";

export const dappBackend: Module = {
  slug: "dapp-backend",
  phase: "fullstack",
  title: "dApp backend: SIWE auth and event indexing",
  tagline: "Where your backend skills become a moat: wallet-based auth, Postgres-backed indexers that survive reorgs, typed APIs, and server-side signers.",
  hours: "8–10 hrs",
  outcomes: [
    "Decide what belongs on-chain, in an indexer, and in a classic backend",
    "Implement Sign-In with Ethereum (EIP-4361) with nonces and sessions in Next.js 16",
    "Build a Ponder indexer that turns events into Postgres tables with an API",
    "Handle reorgs, idempotency and confirmations correctly",
    "Send server-side transactions safely with nonce and key management",
    "Query indexed data from Server Components and gate it behind SIWE",
  ],
  lessons: [
    {
      slug: "backend-role",
      title: "What a Web3 backend is for",
      minutes: 14,
      summary: "The chain is the source of truth for money. Everything else (search, history, profiles, notifications) is still your job.",
      blocks: [
        { kind: "compare", left: "Belongs on-chain", right: "Belongs in your backend", rows: [
          ["Balances, ownership, rules that move value", "Search, sorting, pagination, aggregates"],
          ["Permissionless verification", "User profiles, preferences, emails"],
          ["Events (the audit log)", "Indexed tables built from those events"],
          ["Minimal data (hashes, roots, ids)", "Large data: images, metadata (or IPFS/Arweave)"],
          ["—", "Notifications, webhooks, analytics, rate limits, KYC status"],
        ] },
        { kind: "callout", tone: "key", title: "The golden rule", text: "Your backend may **cache, index and enrich** chain data. It must never be the authority on who owns what. If your DB and the chain disagree, the chain wins, so design every table so it can be **rebuilt from events**." },
        { kind: "terms", items: [
          ["Indexer", "Consumes logs, writes DB rows, serves an API: Ponder, The Graph, Envio, or custom"],
          ["SIWE", "Wallet-signature login producing a normal session cookie"],
          ["Relayer", "Server wallet that submits txs (meta-transactions, keepers, payouts)"],
          ["Webhooks", "Alchemy Notify or QuickNode Streams push events to your API"],
        ] },
      ],
    },
    {
      slug: "siwe-auth",
      title: "Sign-In with Ethereum",
      minutes: 20,
      summary: "Passwordless auth where the 'password' is a signature, built on sessions you already understand.",
      blocks: [
        { kind: "list", ordered: true, items: [
          "Client asks the server for a **nonce** (random, single-use, stored in the session).",
          "Client builds an **EIP-4361 message** (domain, address, statement, uri, chainId, nonce, issuedAt) and the wallet signs it. No gas is used.",
          "Server **verifies**: parses the message, checks domain and nonce, and verifies the signature. This includes smart-contract wallets via ERC-1271 and ERC-6492.",
          "Server sets a normal **httpOnly session cookie** with the address. Clears the nonce.",
        ] },
        { kind: "code", snippet: { lang: "text", file: "siwe message", code: `localhost:3000 wants you to sign in with your Ethereum account:
0xA11ce0000000000000000000000000000000A11cE

Sign in to PiggyBank.

URI: http://localhost:3000
Version: 1
Chain ID: 11155111
Nonce: 3f9c1b7a52e84d1a
Issued At: 2026-12-03T10:00:00.000Z` } },
        { kind: "code", snippet: { lang: "typescript", file: "src/app/api/auth/verify/route.ts", code: `import { NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import { parseSiweMessage } from "viem/siwe";
import { sepolia } from "viem/chains";
import { getSession } from "@/lib/session";

const client = createPublicClient({ chain: sepolia, transport: http(process.env.SEPOLIA_RPC_URL) });

export async function POST(req: Request) {
  const { message, signature } = await req.json();
  const session = await getSession();
  const parsed = parseSiweMessage(message);

  const valid = await client.verifySiweMessage({
    message,
    signature,
    domain: new URL(process.env.APP_URL!).host,
    nonce: session.nonce,
  });

  if (!valid || !parsed.address) return NextResponse.json({ error: "invalid signature" }, { status: 401 });

  session.address = parsed.address;
  session.nonce = undefined;
  await session.save();
  return NextResponse.json({ address: parsed.address });
}`, highlight: [14, 15, 16, 17, 18, 19, 23, 24, 25] } },
        { kind: "callout", tone: "warn", title: "What makes SIWE secure", text: "The **nonce** stops replay of an old signature. The **domain** check stops a phishing site from reusing a signature made for it. Using `verifySiweMessage` (not raw `ecrecover`) supports smart wallets like Safe and Coinbase Smart Wallet, which sign via ERC-1271." },
        { kind: "callout", tone: "bridge", title: "Everything after login is Web2", text: "Once verified, the address is just a user id. Store a `users` row keyed by address, use your normal session middleware, RBAC and rate limiting. Libraries like Auth.js have SIWE providers if you want it inside an existing auth stack." },
      ],
    },
    {
      slug: "indexing-events",
      title: "Indexing events into Postgres",
      minutes: 22,
      summary: "Turn an append-only event log into queryable tables, correctly, through reorgs.",
      blocks: [
        { kind: "p", text: "An indexer backfills all historical logs for your contracts from a start block, then follows new blocks in real time. For each event it runs your handler, which writes rows. It is event sourcing, with the blockchain as the event store." },
        { kind: "compare", left: "Option", right: "When", rows: [
          ["**Ponder** (TypeScript, Postgres)", "Full-stack TS teams. Type-safe handlers, SQL/GraphQL API, hot reload. **Our choice**"],
          ["The Graph (subgraphs, AssemblyScript)", "Decentralized hosting, ecosystem standard for public protocols"],
          ["Envio / Goldsky / Subsquid", "High-throughput, multi-chain, hosted"],
          ["Custom (viem + your DB)", "One or two events, or full control. You own reorg handling"],
        ] },
        { kind: "h", text: "Reorgs and idempotency" },
        { kind: "list", items: [
          "A **reorg** replaces the last few blocks. Events you indexed may vanish or change. Ponder tracks unfinalized blocks and rolls back rows automatically.",
          "Custom indexers must store `blockNumber` and `blockHash`, check that each new block's `parentHash` matches, and delete rows above the fork point.",
          "Use the natural unique key **(chainId, txHash, logIndex)** as the row id, so reprocessing is idempotent (upsert, not duplicate).",
          "For irreversible side effects (emails, payouts, crediting off-chain balances) **wait for finality** (`blockTag: \"finalized\"`) or N confirmations.",
        ] },
        { kind: "code", snippet: { lang: "typescript", file: "src/index.ts", code: `import { ponder } from "ponder:registry";
import { deposit, depositor } from "ponder:schema";

ponder.on("PiggyBank:Deposited", async ({ event, context }) => {
  await context.db.insert(deposit).values({
    id: event.id,
    from: event.args.from,
    amount: event.args.amount,
    blockNumber: event.block.number,
    timestamp: event.block.timestamp,
    txHash: event.transaction.hash,
  });

  await context.db
    .insert(depositor)
    .values({ address: event.args.from, total: event.args.amount, count: 1 })
    .onConflictDoUpdate((row) => ({ total: row.total + event.args.amount, count: row.count + 1 }));
});`, highlight: [6, 17] } },
      ],
    },
    {
      slug: "server-transactions",
      title: "Server-side signers and relayers",
      minutes: 14,
      summary: "When your backend must send transactions: keepers, payouts, gasless relays.",
      blocks: [
        { kind: "p", text: "Sometimes the server sends transactions: a cron that calls `harvest()`, a relayer paying gas for users, a payout job. Now you're operating a hot wallet. Treat its key like production database credentials, or more carefully." },
        { kind: "code", snippet: { lang: "typescript", file: "src/jobs/harvest.ts", code: `import { createWalletClient, createPublicClient, http, publicActions } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { nonceManager } from "viem";
import { stakingAbi } from "@/generated";

const account = privateKeyToAccount(process.env.KEEPER_KEY as \`0x\${string}\`, { nonceManager });
const client = createWalletClient({ account, chain: sepolia, transport: http(process.env.SEPOLIA_RPC_URL) }).extend(publicActions);

export async function harvest(address: \`0x\${string}\`) {
  const { request } = await client.simulateContract({ address, abi: stakingAbi, functionName: "harvest" });
  const hash = await client.writeContract(request);
  const receipt = await client.waitForTransactionReceipt({ hash, confirmations: 2 });
  if (receipt.status !== "success") throw new Error("harvest reverted: " + hash);
  return receipt;
}`, highlight: [7, 11, 13] } },
        { kind: "list", items: [
          "**Nonce management**: concurrent sends from one key collide. Use viem's `nonceManager`, a queue, or one key per worker.",
          "**Stuck txs**: if a tx isn't mined in N blocks, resend the same nonce with ~12%+ higher fees.",
          "**Keys**: a KMS or HSM (AWS KMS, GCP KMS, Turnkey, Privy server wallets), never a plain env var in production. Keep the minimum balance and top up automatically.",
          "**Least privilege on-chain**: give the keeper a narrow role (`KEEPER_ROLE` that can only call `harvest`), never owner.",
        ] },
      ],
    },
  ],
  lab: {
    title: "Ponder indexer + SIWE-gated dashboard",
    intro: "Index every PiggyBank deposit into Postgres with Ponder, expose SQL, GraphQL and REST, then add Sign-In with Ethereum to your Next.js dApp and show each signed-in user their own deposit history from the indexer.",
    repo: "web3-learning/07-piggy-backend",
    steps: [
      {
        title: "Create the Ponder project",
        body: ["Ponder ships a scaffolder. Choose the default template, then replace its contents with yours. In dev it uses embedded PGlite. Set `DATABASE_URL` for real Postgres."],
        snippets: [{ lang: "bash", file: "terminal", code: `pnpm create ponder piggy-indexer
cd piggy-indexer
mkdir -p abis
echo "PONDER_RPC_URL_11155111=$SEPOLIA_RPC_URL" >> .env.local` }],
      },
      {
        title: "Config: chain, contract, start block",
        body: ["Export the ABI `as const` so handlers get typed args. Set `startBlock` to your deploy block (from `run-latest.json` or Etherscan) so the backfill doesn't scan from genesis."],
        snippets: [{ lang: "typescript", file: "abis/PiggyBankAbi.ts", code: `export const PiggyBankAbi = [
  { type: "event", name: "Deposited", inputs: [{ name: "from", type: "address", indexed: true }, { name: "amount", type: "uint256", indexed: false }], anonymous: false },
  { type: "event", name: "Withdrawn", inputs: [{ name: "amount", type: "uint256", indexed: false }], anonymous: false },
] as const;` }, { lang: "typescript", file: "ponder.config.ts", code: `import { createConfig } from "ponder";
import { PiggyBankAbi } from "./abis/PiggyBankAbi";

export default createConfig({
  chains: {
    sepolia: { id: 11155111, rpc: process.env.PONDER_RPC_URL_11155111 },
  },
  contracts: {
    PiggyBank: {
      chain: "sepolia",
      abi: PiggyBankAbi,
      address: "0xYourPiggyBankAddress",
      startBlock: 7_000_000,
    },
  },
});` }],
      },
      {
        title: "Schema",
        body: ["One row per deposit (immutable facts), one aggregate per depositor (derived state), one row per withdrawal. Index the column you'll filter by."],
        snippets: [{ lang: "typescript", file: "ponder.schema.ts", code: `import { index, onchainTable } from "ponder";

export const deposit = onchainTable(
  "deposit",
  (t) => ({
    id: t.text().primaryKey(),
    from: t.hex().notNull(),
    amount: t.bigint().notNull(),
    blockNumber: t.bigint().notNull(),
    timestamp: t.bigint().notNull(),
    txHash: t.hex().notNull(),
  }),
  (table) => ({ fromIdx: index().on(table.from) }),
);

export const depositor = onchainTable("depositor", (t) => ({
  address: t.hex().primaryKey(),
  total: t.bigint().notNull(),
  count: t.integer().notNull(),
}));

export const withdrawal = onchainTable("withdrawal", (t) => ({
  id: t.text().primaryKey(),
  amount: t.bigint().notNull(),
  timestamp: t.bigint().notNull(),
  txHash: t.hex().notNull(),
}));` }],
      },
      {
        title: "Indexing functions",
        body: ["Add the `Deposited` handler from lesson 3 to `src/index.ts`, plus a `Withdrawn` handler inserting into `withdrawal`. Run dev mode and watch the backfill."],
        snippets: [{ lang: "typescript", file: "src/index.ts", code: `ponder.on("PiggyBank:Withdrawn", async ({ event, context }) => {
  await context.db.insert(withdrawal).values({
    id: event.id,
    amount: event.args.amount,
    timestamp: event.block.timestamp,
    txHash: event.transaction.hash,
  });
});` }, { lang: "bash", file: "terminal", code: `pnpm dev` }],
        expect: "The terminal UI shows the backfill reaching 100%, then live sync. Deposit from your dApp and see the event count increase.",
      },
      {
        title: "API: GraphQL, SQL and a REST route",
        body: ["Ponder's API is a Hono app. Mount the built-in GraphQL and SQL-over-HTTP middlewares and add a custom REST route. JSON can't serialize bigint, so use `replaceBigInts`."],
        snippets: [{ lang: "typescript", file: "src/api/index.ts", code: `import { Hono } from "hono";
import { db } from "ponder:api";
import schema from "ponder:schema";
import { client, desc, eq, graphql, replaceBigInts } from "ponder";

const app = new Hono();

app.use("/graphql", graphql({ db, schema }));
app.use("/sql/*", client({ db, schema }));

app.get("/deposits/:address", async (c) => {
  const address = c.req.param("address").toLowerCase() as \`0x\${string}\`;
  const rows = await db
    .select()
    .from(schema.deposit)
    .where(eq(schema.deposit.from, address))
    .orderBy(desc(schema.deposit.blockNumber))
    .limit(50);
  return c.json(replaceBigInts(rows, (v) => String(v)));
});

export default app;` }, { lang: "bash", file: "terminal", code: `curl -s localhost:42069/deposits/$DEV | jq
curl -s localhost:42069/graphql -H 'content-type: application/json' \\
  -d '{"query":"{ depositors(orderBy: \\"total\\", orderDirection: \\"desc\\", limit: 5) { items { address total count } } }"}' | jq` }],
        expect: "Your deposits as JSON, and a top-5 depositor leaderboard from GraphQL.",
      },
      {
        title: "Session + nonce routes in the Next.js app",
        body: ["Back in `piggy-dapp`. `iron-session` gives encrypted, stateless cookie sessions. The password must be 32+ random characters."],
        snippets: [{ lang: "bash", file: "terminal", code: `pnpm add iron-session
echo "SESSION_SECRET=$(openssl rand -hex 32)" >> .env.local
echo "APP_URL=http://localhost:3000" >> .env.local
echo "SEPOLIA_RPC_URL=$SEPOLIA_RPC_URL" >> .env.local
echo "INDEXER_URL=http://localhost:42069" >> .env.local` }, { lang: "typescript", file: "src/lib/session.ts", code: `import { cookies } from "next/headers";
import { getIronSession } from "iron-session";

export type SessionData = { nonce?: string; address?: \`0x\${string}\` };

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), {
    password: process.env.SESSION_SECRET!,
    cookieName: "piggy_session",
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" },
  });
}` }, { lang: "typescript", file: "src/app/api/auth/nonce/route.ts", code: `import { generateSiweNonce } from "viem/siwe";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  session.nonce = generateSiweNonce();
  await session.save();
  return Response.json({ nonce: session.nonce });
}` }],
      },
      {
        title: "Verify and logout routes",
        body: ["Add the verify route from lesson 2 at `src/app/api/auth/verify/route.ts`, and a logout route that destroys the session."],
        snippets: [{ lang: "typescript", file: "src/app/api/auth/logout/route.ts", code: `import { getSession } from "@/lib/session";

export async function POST() {
  const session = await getSession();
  session.destroy();
  return Response.json({ ok: true });
}` }],
      },
      {
        title: "Client sign-in button",
        body: ["Build the EIP-4361 message with viem, have the wallet sign it, post it to verify, then refresh so Server Components see the session."],
        snippets: [{ lang: "tsx", file: "src/components/sign-in.tsx", code: `"use client";

import { useRouter } from "next/navigation";
import { createSiweMessage } from "viem/siwe";
import { useChainId, useConnection, useSignMessage } from "wagmi";

export function SignIn() {
  const router = useRouter();
  const { address } = useConnection();
  const chainId = useChainId();
  const sign = useSignMessage();

  const signIn = async () => {
    if (!address) return;
    const { nonce } = await fetch("/api/auth/nonce").then((r) => r.json());
    const message = createSiweMessage({
      domain: window.location.host,
      address,
      statement: "Sign in to PiggyBank.",
      uri: window.location.origin,
      version: "1",
      chainId,
      nonce,
    });
    const signature = await sign.mutateAsync({ message });
    const res = await fetch("/api/auth/verify", { method: "POST", body: JSON.stringify({ message, signature }) });
    if (res.ok) router.refresh();
  };

  return (
    <button onClick={signIn} disabled={!address || sign.isPending}>
      {sign.isPending ? "Sign in wallet…" : "Sign in with Ethereum"}
    </button>
  );
}` }],
      },
      {
        title: "A gated Server Component that reads the indexer",
        body: ["The session address is trusted server-side, so query the indexer directly from the Server Component. No client fetching and no exposed indexer URL."],
        snippets: [{ lang: "tsx", file: "src/app/me/page.tsx", code: `import { redirect } from "next/navigation";
import { formatEther } from "viem";
import { getSession } from "@/lib/session";

type Deposit = { id: string; amount: string; timestamp: string; txHash: string };

export default async function MePage() {
  const { address } = await getSession();
  if (!address) redirect("/");

  const deposits: Deposit[] = await fetch(process.env.INDEXER_URL + "/deposits/" + address, { next: { revalidate: 10 } }).then((r) => r.json());
  const total = deposits.reduce((sum, d) => sum + BigInt(d.amount), 0n);

  return (
    <main>
      <h1>{formatEther(total)} ETH deposited across {deposits.length} deposits</h1>
      <ul>
        {deposits.map((d) => (
          <li key={d.id}>
            {new Date(Number(d.timestamp) * 1000).toLocaleString()} · {formatEther(BigInt(d.amount))} ETH
          </li>
        ))}
      </ul>
    </main>
  );
}` }],
        expect: "Signed out, `/me` redirects home. Signed in, it lists your deposits with no wallet connection needed on that page.",
      },
    ],
    challenges: [
      "Run Ponder against real Postgres in Docker (`DATABASE_URL=postgres://…`) and deploy it to Railway, Render or Fly with a persistent volume.",
      "Write a custom indexer for `Deposited` with viem `watchContractEvent` + Drizzle that handles reorgs by storing blockHash and rolling back on parent mismatch. Compare its complexity with Ponder.",
      "Send an email or Telegram message when a deposit over 0.1 ETH is **finalized**, not just mined.",
      "Add an ERC-1271 smart-wallet sign-in test using a Safe or Coinbase Smart Wallet on Sepolia.",
    ],
  },
  exam: [
    { q: "If your database and the chain disagree about a balance, which is right?", options: ["The database", "The chain", "Whichever was updated last", "The frontend cache"], answer: 1, why: "The chain is the source of truth for value. Indexed data must be rebuildable from events." },
    { q: "What does the SIWE nonce protect against?", options: ["Gas spikes", "Replay of a previously captured signature", "Wrong chainId", "XSS"], answer: 1, why: "A single-use server-issued nonce makes each signature valid for one login only." },
    { q: "Why use `verifySiweMessage` instead of raw ecrecover?", options: ["It's faster", "It validates message fields and supports smart-contract wallets via ERC-1271/6492", "It doesn't need an RPC", "ecrecover is deprecated"], answer: 1, why: "Smart wallets don't have a single EOA key. Verification calls isValidSignature on the wallet contract." },
    { q: "What is a good idempotent id for an indexed event row?", options: ["An auto-increment integer", "chainId + txHash + logIndex", "The block timestamp", "The sender address"], answer: 1, why: "That tuple uniquely identifies a log, so re-processing upserts the same row instead of duplicating." },
    { q: "When should a backend send an irreversible side effect, such as an email receipt for a payment?", options: ["When the tx is in the mempool", "After inclusion in any block", "After finality or enough confirmations", "Immediately on wallet signature"], answer: 2, why: "Recent blocks can be reorged out. Waiting for finality avoids acting on events that disappear." },
    { q: "Two jobs send transactions from the same key at the same time. What breaks?", options: ["Nothing", "Nonce collisions, so one tx replaces or blocks the other", "The key gets revoked", "Gas doubles"], answer: 1, why: "Each tx needs a unique sequential nonce. Concurrency needs a nonce manager, a queue or separate keys." },
    { q: "Why can't Hono's c.json serialize Ponder rows directly?", options: ["Rows are encrypted", "They contain bigint values", "Hono doesn't support arrays", "Rows are Promises"], answer: 1, why: "JSON.stringify throws on bigint. Convert with replaceBigInts or a custom replacer." },
    { q: "What role should a keeper wallet have on your contract?", options: ["Owner", "DEFAULT_ADMIN_ROLE", "A narrow role allowing only its specific function", "None, use tx.origin"], answer: 2, why: "Least privilege: if the hot key leaks, the blast radius is one harmless function." },
  ],
  interview: [
    { q: "How do you authenticate users in a dApp?", a: "Sign-In with Ethereum. The server issues a single-use nonce. The client builds an EIP-4361 message with domain, address, chainId and nonce, and the wallet signs it. The server verifies it with viem's verifySiweMessage, which checks the fields and supports smart wallets via ERC-1271/6492, then issues a normal httpOnly session cookie. After that it's standard web auth: sessions, RBAC, rate limits, with the address as the user id." },
    { q: "How would you build a transaction history page for a protocol?", a: "Index the protocol's events with an indexer like Ponder into Postgres: immutable event rows keyed by chainId, txHash and logIndex, plus derived aggregates. Handle reorgs, which Ponder does automatically, or with block hash tracking if custom. Expose a paginated API, and render it from Server Components or React Query. Never scan logs from the browser." },
    { q: "What are the challenges of indexing blockchain data?", a: "Reorgs that invalidate recent rows, so you need rollback and idempotent writes. Backfilling millions of blocks within RPC rate limits. Consistency between event-derived state and contract state. Multi-chain ordering. Deciding when data is final enough to trigger side effects. And schema migrations, which usually mean a full re-index, so the design must stay rebuildable from events." },
    { q: "How do you run a backend that sends transactions?", a: "A dedicated keeper key held in a KMS or a managed signer, with only a narrow on-chain role. A nonce manager or a serialized queue, simulation before sending, receipt monitoring with retries that replace stuck txs at the same nonce with higher fees, alerting on low balance, and confirmations before marking work done. Funds on the hot key kept at the minimum." },
  ],
  checkpoint: "Ponder indexes PiggyBank into Postgres with GraphQL and REST, your dApp has SIWE sign-in, and `/me` renders your own deposit history server-side from the indexer.",
};
