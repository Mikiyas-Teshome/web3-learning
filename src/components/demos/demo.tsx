"use client";

import type { DemoId } from "@/content/types";
import { ChainDemo } from "./chain-demo";
import { GasDemo } from "./gas-demo";
import { UnitsDemo } from "./units-demo";
import { AbiDemo } from "./abi-demo";
import { ReentrancyDemo } from "./reentrancy-demo";
import { RewardsDemo } from "./rewards-demo";

const DEMOS: Record<DemoId, () => React.ReactNode> = {
  chain: ChainDemo,
  gas: GasDemo,
  units: UnitsDemo,
  abi: AbiDemo,
  reentrancy: ReentrancyDemo,
  rewards: RewardsDemo,
};

export function Demo({ id }: { id: DemoId }) {
  const C = DEMOS[id];
  return <C />;
}
