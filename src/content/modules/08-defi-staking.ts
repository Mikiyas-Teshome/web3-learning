import type { Module } from "../types";

export const defiStaking: Module = {
  slug: "defi-staking",
  phase: "products",
  title: "DeFi: staking rewards and vaults",
  tagline: "Implement the reward-per-token accumulator used across DeFi, understand ERC-4626 vault math and its inflation attack, and read Chainlink prices safely.",
  hours: "8–10 hrs",
  outcomes: [
    "Explain AMMs, lending, vaults and staking at the level clients discuss them",
    "Derive and implement the reward-per-token accumulator (O(1) fair rewards)",
    "Reason about ERC-4626 share math, rounding direction and the inflation attack",
    "Read Chainlink feeds with staleness and decimals handled",
    "Prove a rewards contract solvent with invariant tests",
    "Build a staking UI with a live-ticking earned balance",
  ],
  lessons: [
    {
      slug: "defi-primitives",
      title: "DeFi primitives in one sitting",
      minutes: 16,
      summary: "Swaps, loans, vaults and staking: the four building blocks clients will ask you to build or integrate.",
      blocks: [
        { kind: "terms", items: [
          ["AMM (Uniswap)", "Pool of two tokens priced by a formula. v2: `x · y = k`. v3/v4: concentrated liquidity, hooks"],
          ["Lending (Aave, Morpho)", "Deposit collateral, borrow up to an LTV. Liquidation if the health factor < 1"],
          ["Vault (ERC-4626)", "Deposit assets, receive shares. Share price rises as the strategy earns"],
          ["Staking / farming", "Lock token A, earn token B over time, pro rata by stake × time"],
          ["Stablecoins", "USDC (fiat-backed), DAI/USDS (crypto-backed), the unit of account for most of DeFi"],
          ["Composability", "Each protocol is a public API. A vault can deposit into Aave, which accepts Uniswap LP tokens…"],
        ] },
        { kind: "code", snippet: { lang: "solidity", file: "constant-product.sol", code: `function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) pure returns (uint256) {
    uint256 amountInWithFee = amountIn * 997;
    return (amountInWithFee * reserveOut) / (reserveIn * 1000 + amountInWithFee);
}` } },
        { kind: "p", text: "That one function is Uniswap v2's pricing: a 0.3% fee, then keep `x · y` constant. Bigger trades move the price more (**price impact**). It's also why AMM spot prices are manipulable within one transaction, as you saw in Module 5." },
        { kind: "callout", tone: "bridge", title: "Protocols are public microservices", text: "No API keys, no rate limits, no ToS: any contract can call Uniswap or Aave atomically inside one transaction. That composability is DeFi's superpower and its biggest risk: your protocol inherits the risk of everything it integrates." },
      ],
    },
    {
      slug: "reward-per-token",
      title: "The reward-per-token accumulator",
      minutes: 24,
      summary: "Distribute a stream of rewards fairly to changing stakers without ever looping over them.",
      blocks: [
        { kind: "p", text: "Rewards stream at `rewardRate` tokens per second, shared by stake. The naive solution loops over every staker each second, which is impossible on-chain. The trick: track one global number, **reward per staked token**, that only ever grows." },
        { kind: "list", ordered: true, items: [
          "`rewardPerToken += rewardRate × Δt / totalStaked` whenever anything changes. 'Each staked token has now earned this much more.'",
          "Each user remembers the value at their last update: `userRewardPerTokenPaid`.",
          "Their pending reward = `balance × (rewardPerToken − userRewardPerTokenPaid) + rewards[user]`.",
          "Before any stake, withdraw or claim, **update** the global value and the caller's snapshot, then change balances.",
        ] },
        { kind: "demo", id: "rewards" },
        { kind: "code", snippet: { lang: "solidity", file: "core.sol", code: `function rewardPerToken() public view returns (uint256) {
    if (totalSupply == 0) return rewardPerTokenStored;
    return rewardPerTokenStored + (rewardRate * (lastTimeRewardApplicable() - updatedAt) * 1e18) / totalSupply;
}

function earned(address account) public view returns (uint256) {
    return (balanceOf[account] * (rewardPerToken() - userRewardPerTokenPaid[account])) / 1e18 + rewards[account];
}

modifier updateReward(address account) {
    rewardPerTokenStored = rewardPerToken();
    updatedAt = lastTimeRewardApplicable();
    if (account != address(0)) {
        rewards[account] = earned(account);
        userRewardPerTokenPaid[account] = rewardPerTokenStored;
    }
    _;
}`, highlight: [3, 7, 11, 12, 14, 15] } },
        { kind: "callout", tone: "key", title: "Why the 1e18 scaling?", text: "`rewardRate × Δt / totalSupply` is usually a fraction below 1 per token, and integer division would floor it to zero. Multiplying by 1e18 first keeps 18 digits of precision. `earned()` divides it back out. The same pattern powers Compound's borrow index, Aave's liquidity index and MasterChef." },
        { kind: "callout", tone: "bridge", title: "Like a running total in SQL", text: "It's a cumulative-sum column. Instead of recomputing `SUM(rate × share)` over all users and time, you store the cumulative value and subtract each user's snapshot. O(1) per action, regardless of how many users exist." },
      ],
    },
    {
      slug: "erc4626-vaults",
      title: "ERC-4626 vaults and share math",
      minutes: 18,
      summary: "Shares, assets, rounding and the donation attack every vault must defend against.",
      blocks: [
        { kind: "p", text: "ERC-4626 standardizes tokenized vaults: `deposit(assets) → shares`, `redeem(shares) → assets`, plus `previewDeposit`, `convertToShares` and `totalAssets`. A share is a claim on a fraction of `totalAssets()`. As the strategy earns, `totalAssets` grows and each share is worth more." },
        { kind: "code", snippet: { lang: "solidity", file: "share-math.sol", code: `shares = assets * totalSupply / totalAssets;
assets = shares * totalAssets / totalSupply;` } },
        { kind: "h", text: "The inflation (donation) attack" },
        { kind: "list", ordered: true, items: [
          "The attacker is first depositor: deposits 1 wei and gets 1 share.",
          "The attacker **donates** 10,000 USDC directly to the vault (a plain transfer, no shares minted). Now 1 share = 10,000 USDC + 1 wei.",
          "The victim deposits 19,999 USDC: `19,999 × 1 / 10,000.000001` rounds down to **1 share**.",
          "The attacker redeems their share for half of ~30,000 USDC, stealing ~5,000 from the victim.",
        ] },
        { kind: "callout", tone: "tip", title: "Defences", text: "OpenZeppelin's ERC4626 uses **virtual shares and assets** (`_decimalsOffset()`), which makes the attack unprofitable. Also: seed the vault with a dead deposit at deploy, track assets internally instead of `balanceOf(this)`, and always round **in the vault's favour**: down when minting shares on deposit, up when computing assets required for withdraw." },
      ],
    },
    {
      slug: "chainlink-prices",
      title: "Reading Chainlink prices",
      minutes: 12,
      summary: "Price feeds, decimals, staleness, and the L2 sequencer gotcha.",
      blocks: [
        { kind: "code", snippet: { lang: "solidity", file: "src/PriceReader.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface AggregatorV3Interface {
    function decimals() external view returns (uint8);
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80);
}

contract PriceReader {
    AggregatorV3Interface public immutable feed;
    uint256 public immutable heartbeat;

    error BadPrice();
    error StalePrice(uint256 updatedAt);

    constructor(address feed_, uint256 heartbeat_) {
        feed = AggregatorV3Interface(feed_);
        heartbeat = heartbeat_;
    }

    function priceWad() public view returns (uint256) {
        (, int256 answer, , uint256 updatedAt, ) = feed.latestRoundData();
        if (answer <= 0) revert BadPrice();
        if (block.timestamp - updatedAt > heartbeat) revert StalePrice(updatedAt);
        return uint256(answer) * 10 ** (18 - feed.decimals());
    }

    function usdValue(uint256 ethAmountWei) external view returns (uint256 usdWad) {
        return ethAmountWei * priceWad() / 1e18;
    }
}`, highlight: [23, 24, 25] } },
        { kind: "list", items: [
          "USD feeds usually have **8 decimals**, ETH-denominated feeds 18. Read `decimals()`, never hardcode.",
          "Each feed has a **heartbeat** (e.g. 3600s for ETH/USD on mainnet) and a deviation threshold. Stale beyond the heartbeat means something is wrong.",
          "On L2s, check the **sequencer uptime feed**. If the sequencer was down, prices may be stale while the chain catches up.",
          "Sepolia ETH/USD: `0x694AA1769357215DE4FAC081bf1f309aDC325306` (8 decimals).",
        ] },
      ],
    },
  ],
  lab: {
    title: "StakingRewards: contract, invariants and UI",
    intro: "Stake SelamToken (Module 4) and earn a reward token streamed over 7 days. You implement the accumulator, prove fairness with unit tests and solvency with invariants, deploy, fund a reward period, and add a staking page to your dApp with a live-ticking reward counter.",
    repo: "web3-learning/08-staking",
    steps: [
      {
        title: "State and events",
        body: ["New Foundry project with OpenZeppelin. Add `src/StakingRewards.sol` with this skeleton. `stakingToken` and `rewardsToken` must differ for the balance check in step 4 to be correct."],
        snippets: [{ lang: "solidity", file: "src/StakingRewards.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract StakingRewards is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardsToken;

    uint256 public duration = 7 days;
    uint256 public finishAt;
    uint256 public updatedAt;
    uint256 public rewardRate;
    uint256 public rewardPerTokenStored;
    uint256 public totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => uint256) public userRewardPerTokenPaid;
    mapping(address => uint256) public rewards;

    event Staked(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event RewardPaid(address indexed user, uint256 reward);
    event RewardAdded(uint256 reward, uint256 finishAt);

    error ZeroAmount();
    error RewardTooHigh();
    error PeriodActive();
    error SameToken();

    constructor(address staking, address reward, address owner_) Ownable(owner_) {
        if (staking == reward) revert SameToken();
        stakingToken = IERC20(staking);
        rewardsToken = IERC20(reward);
    }
}` }],
      },
      {
        title: "The accumulator",
        body: ["Add `lastTimeRewardApplicable`, plus `rewardPerToken`, `earned` and the `updateReward` modifier from lesson 2. `lastTimeRewardApplicable` caps time at `finishAt` so rewards stop when the period ends."],
        snippets: [{ lang: "solidity", file: "src/StakingRewards.sol", code: `    function lastTimeRewardApplicable() public view returns (uint256) {
        return block.timestamp < finishAt ? block.timestamp : finishAt;
    }` }],
      },
      {
        title: "Stake, withdraw, claim",
        body: ["Every user action runs `updateReward(msg.sender)` first, then follows CEI. `exit()` is a convenience that does both."],
        snippets: [{ lang: "solidity", file: "src/StakingRewards.sol", code: `    function stake(uint256 amount) external nonReentrant updateReward(msg.sender) {
        if (amount == 0) revert ZeroAmount();
        totalSupply += amount;
        balanceOf[msg.sender] += amount;
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        emit Staked(msg.sender, amount);
    }

    function withdraw(uint256 amount) public nonReentrant updateReward(msg.sender) {
        if (amount == 0) revert ZeroAmount();
        balanceOf[msg.sender] -= amount;
        totalSupply -= amount;
        stakingToken.safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, amount);
    }

    function getReward() public nonReentrant updateReward(msg.sender) {
        uint256 reward = rewards[msg.sender];
        if (reward == 0) return;
        rewards[msg.sender] = 0;
        rewardsToken.safeTransfer(msg.sender, reward);
        emit RewardPaid(msg.sender, reward);
    }

    function exit() external {
        withdraw(balanceOf[msg.sender]);
        getReward();
    }` }],
      },
      {
        title: "Funding a reward period",
        body: ["The owner transfers reward tokens in, then calls `notifyRewardAmount`. If a period is active, leftover rewards roll into the new rate. The solvency check makes sure the contract can actually pay what it promises."],
        snippets: [{ lang: "solidity", file: "src/StakingRewards.sol", code: `    function setDuration(uint256 newDuration) external onlyOwner {
        if (block.timestamp < finishAt) revert PeriodActive();
        duration = newDuration;
    }

    function notifyRewardAmount(uint256 amount) external onlyOwner updateReward(address(0)) {
        if (block.timestamp >= finishAt) {
            rewardRate = amount / duration;
        } else {
            uint256 remaining = (finishAt - block.timestamp) * rewardRate;
            rewardRate = (amount + remaining) / duration;
        }
        if (rewardRate == 0) revert ZeroAmount();
        if (rewardRate * duration > rewardsToken.balanceOf(address(this))) revert RewardTooHigh();
        finishAt = block.timestamp + duration;
        updatedAt = block.timestamp;
        emit RewardAdded(amount, finishAt);
    }`, highlight: [14] }],
      },
      {
        title: "Fairness tests",
        body: ["Use OpenZeppelin's `ERC20Mock` for both tokens. Replay the demo's scenario: Alice alone for a day, then Alice and Bob equally for a day. Rewards are 1,000 per day. Integer division of `rewardRate` loses a few wei, so compare approximately."],
        snippets: [{ lang: "solidity", file: "test/StakingRewards.t.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {ERC20Mock} from "@openzeppelin/contracts/mocks/token/ERC20Mock.sol";
import {StakingRewards} from "../src/StakingRewards.sol";

contract StakingRewardsTest is Test {
    ERC20Mock stakeToken;
    ERC20Mock rewardToken;
    StakingRewards staking;
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        stakeToken = new ERC20Mock();
        rewardToken = new ERC20Mock();
        staking = new StakingRewards(address(stakeToken), address(rewardToken), address(this));
        rewardToken.mint(address(staking), 7_000e18);
        staking.notifyRewardAmount(7_000e18);
        for (uint256 i; i < 2; i++) {
            address u = i == 0 ? alice : bob;
            stakeToken.mint(u, 1_000e18);
            vm.prank(u);
            stakeToken.approve(address(staking), type(uint256).max);
        }
    }

    function _stake(address u, uint256 amt) internal {
        vm.prank(u);
        staking.stake(amt);
    }

    function test_SoloStakerEarnsEverything() public {
        _stake(alice, 100e18);
        vm.warp(block.timestamp + 1 days);
        assertApproxEqAbs(staking.earned(alice), 1_000e18, 1e15);
    }

    function test_RewardsSplitByStakeAndTime() public {
        _stake(alice, 100e18);
        vm.warp(block.timestamp + 1 days);
        _stake(bob, 100e18);
        vm.warp(block.timestamp + 1 days);
        assertApproxEqAbs(staking.earned(alice), 1_500e18, 1e15);
        assertApproxEqAbs(staking.earned(bob), 500e18, 1e15);
    }

    function test_RewardsStopAtFinish() public {
        _stake(alice, 100e18);
        vm.warp(block.timestamp + 30 days);
        assertApproxEqAbs(staking.earned(alice), 7_000e18, 1e15);
    }

    function test_RevertWhen_NotifyExceedsBalance() public {
        vm.warp(block.timestamp + 8 days);
        vm.expectRevert(StakingRewards.RewardTooHigh.selector);
        staking.notifyRewardAmount(1_000_000e18);
    }
}`, highlight: [41, 42, 43, 44, 45, 46] }],
        expect: "All four pass. Change the tolerance to 0 and see the rounding dust it was absorbing.",
      },
      {
        title: "Solvency invariant",
        body: ["The core promise: the contract can always pay every staker their principal and every reward owed. Write a handler with `stake`, `withdraw`, `claim` and `warp` across 3 actors, then assert it."],
        snippets: [{ lang: "solidity", file: "test/invariant/Staking.invariant.t.sol", code: `    function invariant_StakeIsFullyBacked() public view {
        assertEq(stakeToken.balanceOf(address(staking)), staking.totalSupply());
    }

    function invariant_RewardsAreSolvent() public view {
        uint256 owed;
        for (uint256 i; i < handler.actorCount(); i++) owed += staking.earned(handler.actor(i));
        assertLe(owed, rewardToken.balanceOf(address(staking)));
    }` }, { lang: "bash", file: "terminal", code: `forge test --mc Invariant -vv
FOUNDRY_PROFILE=ci forge test --mc Invariant` }],
        expect: "Both invariants hold over 256 runs locally and 10,000 fuzz runs in the ci profile.",
      },
      {
        title: "Deploy and fund on Sepolia",
        body: ["Deploy a mintable reward token, the staking contract pointing at SelamToken, transfer rewards in, and notify, all in one script."],
        snippets: [{ lang: "solidity", file: "script/DeployStaking.s.sol", code: `contract DeployStaking is Script {
    function run() external {
        address selam = vm.envAddress("SELAM");
        vm.startBroadcast();
        RewardToken reward = new RewardToken(msg.sender);
        StakingRewards staking = new StakingRewards(selam, address(reward), msg.sender);
        reward.transfer(address(staking), 70_000e18);
        staking.notifyRewardAmount(70_000e18);
        vm.stopBroadcast();
    }
}` }],
      },
      {
        title: "Staking page with a live-ticking counter",
        body: ["Re-run codegen with the new contract. The trick for a smooth counter: read `earned`, `balanceOf`, `rewardRate`, `totalSupply` and `finishAt` once per block, then extrapolate every 100ms on the client with the same formula. The approve → stake flow reuses Module 6's lifecycle pattern."],
        snippets: [{ lang: "typescript", file: "src/lib/use-live-earned.ts", code: `import { useEffect, useState } from "react";

export function useLiveEarned(p: { earned?: bigint; balance?: bigint; rate?: bigint; total?: bigint; finishAt?: bigint; fetchedAt: number }) {
  const [value, setValue] = useState(p.earned ?? 0n);
  useEffect(() => {
    const id = setInterval(() => {
      if (p.earned === undefined || !p.balance || !p.rate || !p.total || !p.finishAt) return setValue(p.earned ?? 0n);
      const nowS = BigInt(Math.floor(Date.now() / 1000));
      const end = nowS < p.finishAt ? nowS : p.finishAt;
      const fetchedS = BigInt(Math.floor(p.fetchedAt / 1000));
      const dt = end > fetchedS ? end - fetchedS : 0n;
      setValue(p.earned + (p.balance * p.rate * dt) / p.total);
    }, 100);
    return () => clearInterval(id);
  }, [p.earned, p.balance, p.rate, p.total, p.finishAt, p.fetchedAt]);
  return value;
}` }],
        expect: "The earned amount ticks up smoothly and snaps to the exact on-chain value each block.",
      },
    ],
    challenges: [
      "Rewards emitted while `totalSupply == 0` are stuck forever. Prove it in a test, then fix it (e.g. start the period on first stake, or add a recoverable leftover).",
      "Convert the staking contract into an ERC-4626 vault that auto-compounds rewards. Defend against the inflation attack and prove it with a PoC test.",
      "Show APR in the UI: `rewardRate × 365 days × rewardPriceUsd / (totalSupply × stakePriceUsd)`, with a mocked or Chainlink price.",
      "Index `Staked`, `Withdrawn` and `RewardPaid` with Ponder and add a leaderboard page.",
    ],
  },
  exam: [
    { q: "Why can't a staking contract loop over all stakers to distribute rewards?", options: ["Solidity has no loops", "Gas grows with the number of users until the tx exceeds the block gas limit", "Loops are insecure", "Events can't be emitted in loops"], answer: 1, why: "Unbounded loops make costs scale with users. Eventually the function becomes uncallable. The accumulator is O(1)." },
    { q: "In the accumulator, what does `userRewardPerTokenPaid[user]` store?", options: ["Total rewards paid", "The global rewardPerToken at the user's last update", "The user's stake", "The reward rate"], answer: 1, why: "It's the user's snapshot. Earned since then = balance × (current − snapshot)." },
    { q: "Why must `updateReward` run before a stake changes the balance?", options: ["To save gas", "So time already elapsed is credited at the old balance before it changes", "To emit an event", "It doesn't matter"], answer: 1, why: "Otherwise the new balance would earn retroactively for time before it was staked." },
    { q: "Why scale `rewardPerToken` by 1e18?", options: ["Tokens have 18 decimals", "To keep precision because the per-token increment is often a fraction", "Required by ERC-20", "Chainlink uses 18 decimals"], answer: 1, why: "Integer division would floor small per-token increments to zero. Scaling preserves precision." },
    { q: "In an ERC-4626 inflation attack, what does the attacker do after a 1-wei deposit?", options: ["Withdraws immediately", "Donates assets directly to inflate the share price so the victim's deposit rounds to few shares", "Calls pause()", "Front-runs with a larger deposit"], answer: 1, why: "Donating raises totalAssets without minting shares, so the victim's deposit rounds down heavily in the attacker's favour." },
    { q: "Which way should a vault round when minting shares for a deposit?", options: ["Up", "Down", "To nearest", "Never round"], answer: 1, why: "Round in the vault's favour: the depositor gets slightly fewer shares, never more than they paid for." },
    { q: "How many decimals do Chainlink USD price feeds typically use?", options: ["18", "8", "6", "0"], answer: 1, why: "Most X/USD feeds use 8 decimals. Always read decimals() rather than assuming." },
    { q: "What extra check do L2 deployments need when reading Chainlink?", options: ["Gas price", "The sequencer uptime feed", "The block number", "Nothing"], answer: 1, why: "If the L2 sequencer was down, prices may be stale. Chainlink provides an uptime feed to check, plus a grace period." },
  ],
  interview: [
    { q: "Explain how a staking rewards contract distributes rewards fairly.", a: "It uses a reward-per-token accumulator. Rewards stream at a fixed rate, and a global rewardPerTokenStored increases by rate × elapsed time / totalStaked, scaled by 1e18. Each user stores a snapshot of that value at their last interaction, and their pending reward is balance × (current − snapshot) plus stored rewards. Before any balance change, we update the global value and the user's snapshot. Everything is O(1) per action, with no loops over users. The same idea underlies Compound's and Aave's indexes." },
    { q: "What is the ERC-4626 inflation attack and how do you prevent it?", a: "When a vault is empty, the first depositor can mint a tiny number of shares and then donate assets directly, inflating the share price so a subsequent depositor's shares round down to almost nothing, and the attacker redeems the difference. Mitigations: OpenZeppelin's virtual shares and assets via a decimals offset, a seed deposit to a dead address at deployment, internal asset accounting, and rounding in the vault's favour." },
    { q: "How would you test a DeFi contract like this?", a: "Unit tests for the math with concrete scenarios and approximate assertions for rounding. Fuzz tests on amounts and timing. Invariants through a handler with multiple actors: stake fully backed, rewards owed ≤ reward balance, total supply equals the sum of balances. Fork tests against real tokens. And explicit tests for edge cases: zero total supply, period end, re-notify mid-period, and token quirks." },
    { q: "How do you safely use an oracle price in a contract?", a: "Chainlink feed with validation: answer positive, updatedAt within the feed's heartbeat, decimals normalized from decimals() rather than assumed, and on L2s the sequencer uptime feed with a grace period. Fallback or pause behaviour defined for when checks fail. Never AMM spot prices. Feed address changes behind a timelock." },
  ],
  checkpoint: "StakingRewards passes unit tests and both invariants at 10,000 runs, is deployed and funded on Sepolia, and your dApp has a staking page with approve → stake → claim and a live-ticking reward counter.",
};
