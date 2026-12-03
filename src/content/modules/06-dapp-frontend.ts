import type { Module } from "../types";

export const dappFrontend: Module = {
  slug: "dapp-frontend",
  phase: "fullstack",
  title: "dApp frontend: Next.js 16 + wagmi + viem",
  tagline: "Your React skills, now wired to wallets and contracts. Typed hooks generated from your Foundry ABI, SSR-safe wallet state, and transaction UX that users trust.",
  hours: "8–10 hrs",
  outcomes: [
    "Explain the browser → wallet (EIP-1193/6963) → RPC → contract data flow",
    "Configure wagmi v3 with SSR cookie storage in the Next.js App Router",
    "Generate fully typed hooks from Foundry artifacts with `@wagmi/cli`",
    "Implement read → simulate → write → wait-for-receipt → invalidate correctly",
    "Decode reverts and user rejections into friendly UI states",
    "Ship a dApp on Vercel against Sepolia",
  ],
  lessons: [
    {
      slug: "dapp-architecture",
      title: "How a dApp is wired",
      minutes: 16,
      summary: "Two paths to the chain: reads go through your RPC, writes go through the user's wallet.",
      blocks: [
        { kind: "compare", left: "Concern", right: "Who handles it", rows: [
          ["Reading state (`eth_call`, logs)", "**Your** RPC (Alchemy etc.) via viem's public client. No wallet needed"],
          ["Signing and sending txs", "The **user's wallet** via the EIP-1193 provider (`window.ethereum` or WalletConnect)"],
          ["Which account / chain", "The wallet. Your app reacts to `accountsChanged` / `chainChanged`"],
          ["Caching and refetching", "TanStack Query, which wagmi uses under the hood"],
          ["History, search, aggregates", "Your **indexer + API** (Module 7). Never loop `eth_getLogs` in the browser"],
        ] },
        { kind: "p", text: "**EIP-1193** standardizes the provider interface: `provider.request({ method, params })` plus events. **EIP-6963** lets multiple installed wallets announce themselves, so MetaMask, Rabby and Coinbase stop fighting over `window.ethereum`. wagmi's `injected()` connector discovers them all." },
        { kind: "callout", tone: "bridge", title: "Map it to what you know", text: "viem is your typed HTTP client (like `fetch` + zod for the chain). wagmi is your React Query layer for it. The wallet is an OAuth popup that signs instead of issuing tokens. The contract ABI is your OpenAPI schema, and `@wagmi/cli` is your OpenAPI codegen." },
        { kind: "h", text: "SSR and the wallet" },
        { kind: "p", text: "The server never has the user's wallet. Server Components can still **read** chain data with a viem public client (great for SEO and first paint: token stats, a contract's public state). Anything account-specific renders on the client. wagmi's `cookieStorage` + `cookieToInitialState` lets the server know the last-connected account, which avoids the 'Connect' → 'address' flicker on refresh." },
        { kind: "code", snippet: { lang: "tsx", file: "app/stats/page.tsx", code: `import { createPublicClient, http, formatEther } from "viem";
import { sepolia } from "viem/chains";
import { piggyBankAddress } from "@/generated";

const client = createPublicClient({ chain: sepolia, transport: http(process.env.SEPOLIA_RPC_URL) });

export const revalidate = 30;

export default async function Stats() {
  const balance = await client.getBalance({ address: piggyBankAddress[sepolia.id] });
  return <p>Vault holds {formatEther(balance)} ETH</p>;
}`, highlight: [7, 10] } },
      ],
    },
    {
      slug: "wagmi-setup",
      title: "wagmi v3 setup and typed ABIs",
      minutes: 18,
      summary: "Config, providers, SSR hydration and codegen, done once and done right.",
      blocks: [
        { kind: "code", snippet: { lang: "typescript", file: "src/lib/wagmi.ts", code: `import { cookieStorage, createConfig, createStorage, http } from "wagmi";
import { anvil, sepolia } from "wagmi/chains";
import { injected } from "wagmi/connectors";

export function getConfig() {
  return createConfig({
    chains: [sepolia, anvil],
    connectors: [injected()],
    ssr: true,
    storage: createStorage({ storage: cookieStorage }),
    transports: {
      [sepolia.id]: http(process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL),
      [anvil.id]: http("http://127.0.0.1:8545"),
    },
  });
}

declare module "wagmi" {
  interface Register {
    config: ReturnType<typeof getConfig>;
  }
}`, highlight: [9, 10, 18, 19, 20, 21, 22] } },
        { kind: "p", text: "The `Register` declaration makes every hook aware of your chains, so `chainId: 1` becomes a type error. Create the config in a function so each request on the server gets its own instance." },
        { kind: "code", snippet: { lang: "tsx", file: "src/app/providers.tsx", code: `"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, type State } from "wagmi";
import { getConfig } from "@/lib/wagmi";

export function Providers({ children, initialState }: { children: ReactNode; initialState?: State }) {
  const [config] = useState(() => getConfig());
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={config} initialState={initialState}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}` } },
        { kind: "code", snippet: { lang: "tsx", file: "src/app/layout.tsx", code: `import { headers } from "next/headers";
import { cookieToInitialState } from "wagmi";
import { getConfig } from "@/lib/wagmi";
import { Providers } from "./providers";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initialState = cookieToInitialState(getConfig(), (await headers()).get("cookie"));
  return (
    <html lang="en">
      <body>
        <Providers initialState={initialState}>{children}</Providers>
      </body>
    </html>
  );
}`, highlight: [7] } },
        { kind: "callout", tone: "warn", title: "Next.js 16: request APIs are async", text: "`headers()`, `cookies()` and route `params` are Promises in Next 15+ and must be awaited. Old tutorials that call `headers().get(...)` synchronously break on Next 16." },
        { kind: "h", text: "Codegen from Foundry" },
        { kind: "code", snippet: { lang: "typescript", file: "wagmi.config.ts", code: `import { defineConfig } from "@wagmi/cli";
import { foundry, react } from "@wagmi/cli/plugins";
import { sepolia } from "wagmi/chains";

export default defineConfig({
  out: "src/generated.ts",
  plugins: [
    foundry({
      project: "../piggybank",
      include: ["PiggyBank.sol/**"],
      deployments: { PiggyBank: { [sepolia.id]: "0xYourPiggyBankAddress" } },
    }),
    react(),
  ],
});` } },
        { kind: "p", text: "`pnpm wagmi generate` emits `piggyBankAbi`, `piggyBankAddress` and hooks like `useReadPiggyBankTimeLeft`, `useSimulatePiggyBankWithdraw`, `useWritePiggyBankWithdraw` and `useWatchPiggyBankDepositedEvent`. The address is chosen automatically from the connected chain, and argument and return types are exact." },
      ],
    },
    {
      slug: "reads-writes-lifecycle",
      title: "Reads, writes and the transaction lifecycle",
      minutes: 22,
      summary: "Simulate first, then write, then wait, then refresh. Every step has a UI state.",
      blocks: [
        { kind: "list", ordered: true, items: [
          "**Read** with `useReadContract` (or generated hooks). Cached by query key, refetched on block or interval.",
          "**Simulate** with `useSimulateContract`. It runs `eth_call` with the user's account and catches reverts **before** the wallet prompt.",
          "**Write**: `mutate(simulation.data.request)` opens the wallet. You get a tx hash, not a result.",
          "**Wait**: `useWaitForTransactionReceipt({ hash })` resolves when mined. Check `status`.",
          "**Refresh**: invalidate the read queries so balances update.",
        ] },
        { kind: "code", snippet: { lang: "tsx", file: "src/components/withdraw-button.tsx", code: `"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useConnection, useWaitForTransactionReceipt } from "wagmi";
import { useSimulatePiggyBankWithdraw, useWritePiggyBankWithdraw } from "@/generated";
import { explainError } from "@/lib/errors";

export function WithdrawButton() {
  const { address } = useConnection();
  const queryClient = useQueryClient();
  const simulation = useSimulatePiggyBankWithdraw({ account: address, query: { enabled: Boolean(address) } });
  const write = useWritePiggyBankWithdraw();
  const receipt = useWaitForTransactionReceipt({ hash: write.data });

  useEffect(() => {
    if (receipt.isSuccess) queryClient.invalidateQueries();
  }, [receipt.isSuccess, queryClient]);

  if (simulation.error) return <p className="text-amber-600">{explainError(simulation.error)}</p>;

  return (
    <button
      disabled={!simulation.data || write.isPending || receipt.isLoading}
      onClick={() => simulation.data && write.mutate(simulation.data.request)}
    >
      {write.isPending ? "Confirm in wallet…" : receipt.isLoading ? "Mining…" : receipt.isSuccess ? "Withdrawn ✓" : "Withdraw"}
    </button>
  );
}`, highlight: [12, 13, 14, 17, 20, 25] } },
        { kind: "callout", tone: "key", title: "isPending ≠ isLoading", text: "`write.isPending` means the wallet popup is open, waiting for the user. `receipt.isLoading` means it was signed and broadcast, waiting for a block. These are two distinct UI states with distinct copy." },
        { kind: "code", snippet: { lang: "typescript", file: "src/lib/errors.ts", code: `import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem";

export function explainError(error: unknown) {
  if (!(error instanceof BaseError)) return "Something went wrong";
  if (error.walk((e) => e instanceof UserRejectedRequestError)) return "You rejected the request";
  const revert = error.walk((e) => e instanceof ContractFunctionRevertedError);
  if (revert instanceof ContractFunctionRevertedError) {
    switch (revert.data?.errorName) {
      case "NotOwner":
        return "Only the owner can withdraw";
      case "StillLocked":
        return "Still locked until " + new Date(Number(revert.data.args?.[0]) * 1000).toLocaleString();
    }
  }
  return error.shortMessage;
}` } },
      ],
    },
    {
      slug: "dapp-ux",
      title: "Transaction UX users trust",
      minutes: 14,
      summary: "Wrong network, pending states, explorer links, number formatting and mobile.",
      blocks: [
        { kind: "list", items: [
          "**Wrong network**: compare `useChainId()` with your target chain and offer a one-click `switchChain({ chainId: sepolia.id })`. Never let a user sign on the wrong chain.",
          "**Every tx gets a link**: `https://sepolia.etherscan.io/tx/<hash>` as soon as you have the hash. Users trust what they can verify.",
          "**Format amounts**: `formatUnits(value, decimals)` and then `Intl.NumberFormat` for display. Keep raw bigint for math.",
          "**Show the cost**: estimate gas × fee and show '≈ $0.03' before the wallet opens.",
          "**Optimistic UI** only for low-risk reads. Balances come from chain or indexer after the receipt.",
          "**Mobile**: most wallets are apps. Add WalletConnect (`walletConnect({ projectId })` + `@walletconnect/ethereum-provider`) or a kit like RainbowKit, ConnectKit or Reown AppKit.",
          "**Disconnected users** still see public data. Don't wall the whole app behind 'Connect'.",
        ] },
        { kind: "callout", tone: "tip", title: "Kits vs DIY", text: "Wallet kits handle the connect modal, wallet lists, ENS avatars and mobile deep links. For client work, use one. In this course you build the connect button by hand once, so you understand what the kit does." },
      ],
    },
  ],
  lab: {
    title: "PiggyBank dApp on Next.js 16",
    intro: "A production-shaped frontend for your Module 3 PiggyBank: SSR-safe wallet state, typed codegen hooks, a countdown, deposit and withdraw flows with full lifecycle states, decoded errors, a live event feed, and a Vercel deploy.",
    repo: "web3-learning/06-piggy-dapp",
    steps: [
      {
        title: "Scaffold the app",
        body: ["Create the app next to your `piggybank` Foundry folder so codegen can read its artifacts."],
        snippets: [{ lang: "bash", file: "terminal", code: `pnpm create next-app@latest piggy-dapp --ts --tailwind --app --src-dir --import-alias "@/*" --use-pnpm
cd piggy-dapp
pnpm add wagmi viem @tanstack/react-query
pnpm add -D @wagmi/cli
echo "NEXT_PUBLIC_SEPOLIA_RPC_URL=$SEPOLIA_RPC_URL" > .env.local` }],
      },
      {
        title: "Generate typed hooks",
        body: ["Create `wagmi.config.ts` from lesson 2 with your deployed Sepolia address, and add a script so codegen reruns whenever contracts change."],
        snippets: [{ lang: "json", file: "package.json", code: `{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "codegen": "wagmi generate"
  }
}` }, { lang: "bash", file: "terminal", code: `(cd ../piggybank && forge build) && pnpm codegen
grep -o "export const use[A-Za-z]*" src/generated.ts` }],
        expect: "A list including `useReadPiggyBankTimeLeft`, `useSimulatePiggyBankWithdraw` and `useWatchPiggyBankDepositedEvent`.",
      },
      {
        title: "Config, providers and SSR hydration",
        body: ["Add `src/lib/wagmi.ts`, `src/app/providers.tsx` and the async `layout.tsx` exactly as in lesson 2. Refresh the page after connecting and confirm there's no 'Connect' flash."],
      },
      {
        title: "Connect button with a network guard",
        body: ["Lists every EIP-6963 wallet found, shows a short address when connected, and forces Sepolia."],
        snippets: [{ lang: "tsx", file: "src/components/connect.tsx", code: `"use client";

import { useChainId, useConnect, useConnection, useConnectors, useDisconnect, useSwitchChain } from "wagmi";
import { sepolia } from "wagmi/chains";

export function Connect() {
  const { address, status } = useConnection();
  const chainId = useChainId();
  const connectors = useConnectors();
  const connect = useConnect();
  const disconnect = useDisconnect();
  const switchChain = useSwitchChain();

  if (status === "connected" && chainId !== sepolia.id) {
    return <button onClick={() => switchChain.mutate({ chainId: sepolia.id })}>Switch to Sepolia</button>;
  }

  if (status === "connected") {
    return (
      <button onClick={() => disconnect.mutate()} title="Disconnect">
        {address.slice(0, 6)}…{address.slice(-4)}
      </button>
    );
  }

  return (
    <div className="flex gap-2">
      {connectors.map((c) => (
        <button key={c.uid} disabled={connect.isPending} onClick={() => connect.mutate({ connector: c })}>
          {c.name}
        </button>
      ))}
    </div>
  );
}`, highlight: [14, 15, 16] }],
      },
      {
        title: "Vault panel: balance and live countdown",
        body: ["Reads are cheap: refetch the balance on every new block, and tick the countdown locally between refetches."],
        snippets: [{ lang: "tsx", file: "src/components/vault.tsx", code: `"use client";

import { useEffect, useState } from "react";
import { formatEther } from "viem";
import { useBalance, useConnection } from "wagmi";
import { sepolia } from "wagmi/chains";
import { piggyBankAddress, useReadPiggyBankOwner, useReadPiggyBankUnlockTime } from "@/generated";

export function Vault() {
  const { address } = useConnection();
  const bank = piggyBankAddress[sepolia.id];
  const balance = useBalance({ address: bank, query: { refetchInterval: 12_000 } });
  const unlock = useReadPiggyBankUnlockTime();
  const owner = useReadPiggyBankOwner();
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const left = unlock.data ? Math.max(0, Number(unlock.data) - now) : null;
  const isOwner = owner.data && address && owner.data.toLowerCase() === address.toLowerCase();

  return (
    <section>
      <h2>{balance.data ? formatEther(balance.data.value) : "…"} ETH saved</h2>
      <p>{left === null ? "…" : left === 0 ? "Unlocked" : "Unlocks in " + left + "s"}</p>
      {isOwner && <p>You own this bank</p>}
    </section>
  );
}` }],
      },
      {
        title: "Deposit: send ETH, wait, refresh",
        body: ["A deposit is a plain ETH transfer that hits `receive()`, so use `useSendTransaction`. Parse the input with `parseEther`, show the explorer link as soon as the hash exists, and invalidate queries on success."],
        snippets: [{ lang: "tsx", file: "src/components/deposit.tsx", code: `"use client";

import { useEffect, useState } from "react";
import { parseEther } from "viem";
import { useQueryClient } from "@tanstack/react-query";
import { useSendTransaction, useWaitForTransactionReceipt } from "wagmi";
import { sepolia } from "wagmi/chains";
import { piggyBankAddress } from "@/generated";
import { explainError } from "@/lib/errors";

export function Deposit() {
  const [amount, setAmount] = useState("0.001");
  const send = useSendTransaction();
  const receipt = useWaitForTransactionReceipt({ hash: send.data });
  const queryClient = useQueryClient();

  useEffect(() => {
    if (receipt.isSuccess) queryClient.invalidateQueries();
  }, [receipt.isSuccess, queryClient]);

  const submit = () => send.mutate({ to: piggyBankAddress[sepolia.id], value: parseEther(amount) });

  return (
    <div>
      <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
      <button onClick={submit} disabled={send.isPending || receipt.isLoading}>
        {send.isPending ? "Confirm in wallet…" : receipt.isLoading ? "Mining…" : "Deposit"}
      </button>
      {send.data && <a href={"https://sepolia.etherscan.io/tx/" + send.data} target="_blank">View tx</a>}
      {send.error && <p>{explainError(send.error)}</p>}
    </div>
  );
}` }],
        expect: "MetaMask opens, the button shows 'Mining…', and the balance updates after the receipt.",
      },
      {
        title: "Withdraw with simulation and decoded errors",
        body: ["Add `src/lib/errors.ts` and `WithdrawButton` from lesson 3. Connect with a non-owner account: the button should explain why before any wallet prompt. Connect as owner before unlock and see the unlock date."],
      },
      {
        title: "Live activity feed",
        body: ["Load history once with the public client, then append live events with the watch hook. For production history, you'd query your indexer (next module) instead."],
        snippets: [{ lang: "tsx", file: "src/components/activity.tsx", code: `"use client";

import { useEffect, useState } from "react";
import { formatEther, type Address } from "viem";
import { usePublicClient } from "wagmi";
import { sepolia } from "wagmi/chains";
import { piggyBankAbi, piggyBankAddress, useWatchPiggyBankDepositedEvent } from "@/generated";

type Row = { from: Address; amount: bigint; tx: string };

export function Activity() {
  const client = usePublicClient({ chainId: sepolia.id });
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    client
      ?.getContractEvents({ address: piggyBankAddress[sepolia.id], abi: piggyBankAbi, eventName: "Deposited", fromBlock: "earliest" })
      .then((logs) => setRows(logs.map((l) => ({ from: l.args.from!, amount: l.args.amount!, tx: l.transactionHash })).reverse()));
  }, [client]);

  useWatchPiggyBankDepositedEvent({
    onLogs: (logs) => setRows((r) => [...logs.map((l) => ({ from: l.args.from!, amount: l.args.amount!, tx: l.transactionHash })), ...r]),
  });

  return (
    <ul>
      {rows.map((r) => (
        <li key={r.tx}>
          {r.from.slice(0, 8)} deposited {formatEther(r.amount)} ETH
        </li>
      ))}
    </ul>
  );
}` }],
        expect: "Deposits from another browser or wallet appear without a refresh.",
      },
      {
        title: "Deploy to Vercel",
        body: ["Push to GitHub, import into Vercel, add `NEXT_PUBLIC_SEPOLIA_RPC_URL` (use a domain-restricted RPC key since it's public), and deploy. Record a 2-minute Loom: connect, deposit, failed early withdraw with the decoded error, live feed."],
        snippets: [{ lang: "bash", file: "terminal", code: `pnpm build
vercel --prod` }],
        expect: "A public URL that works for anyone with MetaMask on Sepolia.",
      },
    ],
    challenges: [
      "Add WalletConnect so the dApp works from a phone wallet, and test it on a real device.",
      "Show the estimated deposit fee in USD before the user clicks, using `useEstimateGas`, `useEstimateFeesPerGas` and a Chainlink ETH/USD read.",
      "Write Playwright tests against Anvil using a mock connector (`mock` from `wagmi/connectors`) so CI can test the full flow without MetaMask.",
      "Render the vault's public stats in a Server Component with `revalidate`, and keep only account-specific UI on the client.",
    ],
  },
  exam: [
    { q: "In a dApp, which component signs transactions?", options: ["Your Next.js server", "The RPC provider", "The user's wallet", "wagmi"], answer: 2, why: "Keys stay in the wallet. Your app asks via the EIP-1193 provider and the wallet signs and broadcasts." },
    { q: "What does EIP-6963 solve?", options: ["Gas estimation", "Multiple injected wallets overwriting window.ethereum", "Contract upgrades", "ENS resolution"], answer: 1, why: "Wallets announce themselves through events, so apps can list all installed wallets instead of racing for one global." },
    { q: "Why call `useSimulateContract` before writing?", options: ["It's required by wagmi", "It catches reverts and prepares the request before opening the wallet", "It makes the tx cheaper", "It signs the tx"], answer: 1, why: "Simulation runs eth_call with the user's account, so you can show 'Still locked' instead of a failed tx or a confusing wallet warning." },
    { q: "`write.isPending` is true. What is the user doing?", options: ["Waiting for a block", "Looking at the wallet confirmation popup", "Nothing, the tx failed", "Switching networks"], answer: 1, why: "isPending covers the mutation, from request until the wallet returns a hash. Mining is tracked with useWaitForTransactionReceipt." },
    { q: "In Next.js 16, how do you read the cookie header in a layout?", options: ["headers().get('cookie')", "(await headers()).get('cookie')", "req.cookies", "process.env.COOKIE"], answer: 1, why: "Request APIs like headers() and cookies() are async and must be awaited." },
    { q: "Why use `cookieStorage` + `cookieToInitialState` with wagmi?", options: ["To store private keys", "So the server can render the last-connected state and avoid a hydration flicker", "It's faster than localStorage", "To support mobile"], answer: 1, why: "The server reads the cookie and passes initialState, so the first paint matches the client's connection state." },
    { q: "Where should a dApp get a user's full transaction history?", options: ["eth_getLogs from block 0 in the browser", "An indexer/API built from events", "The wallet", "localStorage"], answer: 1, why: "Scanning logs client-side is slow and rate-limited. Index events once on the backend and query a database." },
    { q: "Why keep token amounts as bigint in the UI?", options: ["Style preference", "JS Number loses precision beyond 2^53, which breaks 18-decimal values", "bigint renders faster", "wagmi requires strings"], answer: 1, why: "1 ETH is 1e18 wei, far beyond safe integer range. Format only for display." },
  ],
  interview: [
    { q: "How does a frontend interact with a smart contract?", a: "Reads go through a public RPC via viem's public client, using the ABI to encode eth_call and decode the result, and they're cached with TanStack Query through wagmi. Writes go through the user's wallet: I simulate with the user's account to catch reverts, then request the write, which the wallet signs and broadcasts, returning a hash. I wait for the receipt, check status, then invalidate reads or rely on the indexer. ABIs are code-generated from the Foundry artifacts, so everything is typed end to end." },
    { q: "How do you handle SSR with wallets in Next.js?", a: "The server has no wallet, so account-specific UI is client-only. I use wagmi with ssr: true and cookie storage, and in the root layout I await headers() to build initialState from the cookie, so hydration matches and there's no connect flicker. Public chain data can be read in Server Components with a viem client and cached with revalidate, which is good for SEO and first paint." },
    { q: "What makes good transaction UX?", a: "Distinct states for 'confirm in wallet', 'pending on chain', success and failure. Simulation so I can explain failures before the prompt. A network guard with one-click switch. Explorer links as soon as there's a hash. Human error messages decoded from custom errors, and treating user rejection as a non-error. Formatted amounts with the fee shown up front. And not blocking disconnected users from public data." },
    { q: "Why generate ABIs and hooks instead of hand-writing them?", a: "The contract is the source of truth. Codegen from Foundry artifacts gives exact argument and return types, the correct address per chain, and compile-time errors when the contract changes, the same reason we generate API clients from OpenAPI. It removes a whole class of 'frontend calls a function that no longer exists' bugs." },
  ],
  checkpoint: "Your PiggyBank dApp is live on Vercel: wallet connect with network guard, deposit and withdraw with full lifecycle states and decoded errors, and a live activity feed, plus a Loom walkthrough.",
};
