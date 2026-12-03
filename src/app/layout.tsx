import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { SiteHeader } from "@/components/layout/site-header";
import { ProgressProvider } from "@/components/layout/progress-provider";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif" });

export const metadata: Metadata = {
  title: { default: "Web3 by Building", template: "%s · Web3 by Building" },
  description: "A full-stack developer's path to Web3: Solidity, Foundry, wagmi, indexing, DeFi, security and account abstraction, taught by building.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0f" },
  ],
};

const themeScript = `try{var t=localStorage.getItem("theme");if(!t){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${geistMono.variable} ${serif.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh" suppressHydrationWarning>
        <ProgressProvider>
          <SiteHeader />
          {children}
          <footer className="mx-auto max-w-7xl px-5 py-12 text-sm text-muted sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
              <span>Web3 by Building · progress is saved in this browser</span>
              <span className="font-mono text-xs">Solidity · Foundry · viem · wagmi · Ponder · ERC-4337</span>
            </div>
          </footer>
        </ProgressProvider>
      </body>
    </html>
  );
}
