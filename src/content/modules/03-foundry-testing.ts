import type { Module } from "../types";

export const foundryTesting: Module = {
  slug: "foundry-testing",
  phase: "foundations",
  title: "Foundry: test, fuzz, deploy",
  tagline: "Move PiggyBank into a professional workflow: unit tests, fuzzing, invariants, fork tests and scripted, verified deployments.",
  hours: "5–7 hrs",
  outcomes: [
    "Structure a Foundry repo with dependencies, remappings and a pinned compiler",
    "Write unit tests with `vm.prank`, `vm.deal`, `vm.warp`, `expectRevert` and `expectEmit`",
    "Use fuzz tests with `bound` and invariant tests with a handler and ghost variables",
    "Test against real mainnet contracts using a fork",
    "Deploy and verify with a `forge script` you can rerun on any chain",
    "Read traces (`-vvvv`), coverage and gas reports like a reviewer",
  ],
  lessons: [
    {
      slug: "foundry-project",
      title: "Anatomy of a Foundry project",
      minutes: 14,
      summary: "Where everything lives, how dependencies work, and the commands you'll run a hundred times a day.",
      blocks: [
        { kind: "code", snippet: { lang: "text", file: "tree", code: `piggybank/
├── foundry.toml
├── remappings.txt
├── src/PiggyBank.sol
├── test/PiggyBank.t.sol
├── test/invariant/PiggyBank.invariant.t.sol
├── script/DeployPiggyBank.s.sol
├── lib/forge-std
├── lib/openzeppelin-contracts
├── out/
└── broadcast/` } },
        { kind: "compare", left: "JS ecosystem", right: "Foundry", rows: [
          ["npm install pkg", "`forge install OpenZeppelin/openzeppelin-contracts` (git submodule) or `forge soldeer install`"],
          ["tsconfig paths", "`remappings.txt`: `@openzeppelin/=lib/openzeppelin-contracts/`"],
          ["jest / vitest", "`forge test`: tests are written **in Solidity**"],
          ["prettier", "`forge fmt`"],
          ["nodemon", "`forge test --watch`"],
          ["deploy script", "`forge script … --broadcast` writes `broadcast/*/run-latest.json`"],
        ] },
        { kind: "code", snippet: { lang: "toml", file: "foundry.toml", code: `[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc_version = "0.8.28"
optimizer = true
optimizer_runs = 200
fs_permissions = [{ access = "read", path = "./" }]

[profile.default.fuzz]
runs = 1000

[profile.default.invariant]
runs = 256
depth = 50
fail_on_revert = false

[profile.ci.fuzz]
runs = 10000

[rpc_endpoints]
sepolia = "\${SEPOLIA_RPC_URL}"
mainnet = "\${MAINNET_RPC_URL}"

[etherscan]
sepolia = { key = "\${ETHERSCAN_API_KEY}" }` } },
        { kind: "callout", tone: "tip", title: "Profiles", text: "`FOUNDRY_PROFILE=ci forge test` switches to the `ci` profile, which runs 10k fuzz runs in CI and keeps local runs fast. `[rpc_endpoints]` lets you write `--rpc-url sepolia` instead of the full URL." },
        { kind: "terms", items: [
          ["forge build / test / fmt", "Compile, test, format"],
          ["forge test --mt <regex>", "Run matching test functions only"],
          ["forge test -vvvv", "Full call traces, including setUp"],
          ["forge coverage", "Line and branch coverage. Add `--report lcov` for IDE gutters"],
          ["forge snapshot", "Write gas per test to `.gas-snapshot` and diff it in PRs"],
          ["chisel", "Solidity REPL for quick experiments"],
        ] },
      ],
    },
    {
      slug: "unit-tests-cheatcodes",
      title: "Unit tests and cheatcodes",
      minutes: 22,
      summary: "Tests are contracts. Cheatcodes let them impersonate users, mint ETH and bend time.",
      blocks: [
        { kind: "p", text: "A test file is a contract inheriting `forge-std/Test.sol`. `setUp()` runs before **each** test (fresh state, like `beforeEach`). Every `function test_*` is a test case. The test contract itself is `msg.sender` by default, so it deploys and owns whatever it creates." },
        { kind: "terms", items: [
          ["vm.prank(addr)", "The next call comes from `addr`. `startPrank`/`stopPrank` for many calls"],
          ["vm.deal(addr, wei)", "Set an ETH balance"],
          ["deal(token, addr, amt)", "Set an ERC-20 balance (StdCheats), works on forks too"],
          ["vm.warp(ts) / vm.roll(n)", "Set block.timestamp or block.number"],
          ["vm.expectRevert(sel)", "The next call must revert with this selector or encoded error"],
          ["vm.expectEmit(addr)", "The next emitted event must match the one you emit next, from `addr`"],
          ["makeAddr(\"alice\")", "Deterministic labeled address. Traces show `alice` instead of hex"],
          ["vm.sign(pk, digest)", "Sign as a test key. Essential for permit and EIP-712 tests"],
        ] },
        { kind: "code", snippet: { lang: "solidity", file: "pattern.t.sol", code: `function test_RevertWhen_StillLocked() public {
    uint256 unlock = bank.unlockTime();
    vm.expectRevert(abi.encodeWithSelector(PiggyBank.StillLocked.selector, unlock));
    bank.withdraw();
}

function test_DepositEmitsEvent() public {
    vm.expectEmit(address(bank));
    emit PiggyBank.Deposited(alice, 1 ether);
    _deposit(alice, 1 ether);
}`, highlight: [3, 8, 9] } },
        { kind: "callout", tone: "bridge", title: "Name tests like behaviour specs", text: "Foundry's convention: `test_Description`, `test_RevertWhen_Condition`, `testFuzz_Property`, `invariant_Property`. It reads like `describe/it` and auditors expect it. One behaviour per test, Arrange-Act-Assert, the same as you write in Jest." },
        { kind: "callout", tone: "warn", title: "The test contract must accept ETH", text: "If the test contract owns PiggyBank, `withdraw()` sends ETH to it. Without `receive() external payable {}` in the test, the `call` fails and you get `TransferFailed`. This is a classic first-day confusion." },
        { kind: "h", text: "Reading a trace" },
        { kind: "code", snippet: { lang: "text", file: "forge test --mt test_WithdrawAfterUnlock -vvvv", code: `[PASS] test_WithdrawAfterUnlock() (gas: 41233)
Traces:
  [41233] PiggyBankTest::test_WithdrawAfterUnlock()
    ├─ [0] VM::prank(alice: [0x328809Bc894f92807417D2dAD6b7C998c1aFdac6])
    ├─ [1335] PiggyBank::receive{value: 3000000000000000000}()
    │   ├─ emit Deposited(from: alice, amount: 3000000000000000000)
    ├─ [0] VM::warp(86401)
    ├─ [9721] PiggyBank::withdraw()
    │   ├─ emit Withdrawn(amount: 3000000000000000000)
    │   ├─ [55] PiggyBankTest::receive{value: 3000000000000000000}()
    │   │   └─ ← [Stop]
    │   └─ ← [Stop]
    └─ ← [Stop]` } },
      ],
    },
    {
      slug: "fuzz-and-invariants",
      title: "Fuzzing and invariant testing",
      minutes: 20,
      summary: "Let the machine pick the inputs. Then state properties that must hold after any sequence of calls.",
      blocks: [
        { kind: "p", text: "A **fuzz test** is a test with parameters. Foundry calls it hundreds or thousands of times with random and edge-case values (0, max, powers of two). Use `bound(x, min, max)` to shape inputs rather than `vm.assume`, which discards runs and can starve the fuzzer." },
        { kind: "code", snippet: { lang: "solidity", file: "fuzz.t.sol", code: `function testFuzz_AnyDepositIsWithdrawable(uint256 amount) public {
    amount = bound(amount, 1, 1_000_000 ether);
    vm.deal(alice, amount);
    _deposit(alice, amount);

    vm.warp(bank.unlockTime());
    uint256 before = address(this).balance;
    bank.withdraw();

    assertEq(address(this).balance - before, amount);
    assertEq(address(bank).balance, 0);
}`, highlight: [2] } },
        { kind: "h", text: "Invariants: properties of the whole system" },
        { kind: "p", text: "An **invariant test** calls random functions in random order (up to `depth` calls per run) and checks a property after each one. For DeFi this is how you prove 'the sum of user balances never exceeds the vault's assets'. Point the fuzzer at a **handler** contract that wraps your system with bounded, valid actions and tracks **ghost variables**, the expected values computed independently." },
        { kind: "code", snippet: { lang: "solidity", file: "test/invariant/Handler.sol", code: `contract Handler is Test {
    PiggyBank public immutable bank;
    uint256 public ghostDeposited;
    address[] internal actors;

    constructor(PiggyBank _bank) {
        bank = _bank;
        actors.push(makeAddr("a"));
        actors.push(makeAddr("b"));
        actors.push(makeAddr("c"));
    }

    function deposit(uint256 amount, uint256 actorSeed) external {
        amount = bound(amount, 1, 100 ether);
        address actor = actors[actorSeed % actors.length];
        vm.deal(actor, amount);
        vm.prank(actor);
        (bool ok, ) = address(bank).call{value: amount}("");
        require(ok, "deposit failed");
        ghostDeposited += amount;
    }

    function warp(uint256 secs) external {
        vm.warp(block.timestamp + bound(secs, 0, 7 days));
    }
}`, highlight: [3, 20] } },
        { kind: "callout", tone: "key", title: "Think in properties", text: "Good invariants for most contracts: **solvency** (assets ≥ liabilities), **conservation** (sum of balances == totalSupply), **access** (only the owner can ever change X), **monotonicity** (an id counter never decreases). Writing them forces you to state what your contract promises." },
      ],
    },
    {
      slug: "scripts-forks-deploy",
      title: "Fork tests, scripts and verification",
      minutes: 16,
      summary: "Test against real USDC and Uniswap, then deploy with a reproducible script.",
      blocks: [
        { kind: "p", text: "**Fork testing** runs your tests against a snapshot of a live chain, fetched lazily over RPC. You can call real USDC, Chainlink feeds or Uniswap pools without mocks, and use `deal` to give yourself any token. Pin a block number so tests are deterministic and cached." },
        { kind: "code", snippet: { lang: "solidity", file: "test/Fork.t.sol", code: `import {IERC20} from "forge-std/interfaces/IERC20.sol";

contract ForkTest is Test {
    IERC20 constant USDC = IERC20(0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48);

    function setUp() public {
        vm.createSelectFork(vm.rpcUrl("mainnet"), 21_000_000);
    }

    function test_DealUsdc() public {
        address whale = makeAddr("whale");
        deal(address(USDC), whale, 1_000_000e6);
        assertEq(USDC.balanceOf(whale), 1_000_000e6);
        assertEq(USDC.decimals(), 6);
    }
}`, highlight: [7, 12] } },
        { kind: "h", text: "Deploy scripts" },
        { kind: "p", text: "A script is Solidity too. Everything between `vm.startBroadcast()` and `vm.stopBroadcast()` becomes real transactions. Forge first simulates locally, then broadcasts and writes the tx hashes and addresses to `broadcast/<Script>/<chainId>/run-latest.json`. Your frontend can read deployed addresses from there." },
        { kind: "code", snippet: { lang: "solidity", file: "script/DeployPiggyBank.s.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {PiggyBank} from "../src/PiggyBank.sol";

contract DeployPiggyBank is Script {
    function run() external returns (PiggyBank bank) {
        uint256 lockSeconds = vm.envOr("LOCK_SECONDS", uint256(1 days));
        vm.startBroadcast();
        bank = new PiggyBank(lockSeconds);
        vm.stopBroadcast();
        console.log("PiggyBank", address(bank), "unlocks", bank.unlockTime());
    }
}`, highlight: [10, 11, 12] } },
        { kind: "callout", tone: "warn", title: "Never put a funded private key in .env", text: "Use `--account dev` (the encrypted keystore from Module 1), a hardware wallet (`--ledger`), or for real launches a Safe multisig that receives ownership right after deploy. Leaked deployer keys are one of the most common real-world losses." },
      ],
    },
  ],
  lab: {
    title: "A full test suite and a scripted deploy for PiggyBank",
    intro: "Port PiggyBank into a project with 10+ tests: unit, fuzz, invariant and fork. Reach 100% coverage, snapshot gas, then deploy and verify with a script. This is the shape of every client deliverable.",
    repo: "web3-learning/03-piggybank-foundry",
    steps: [
      {
        title: "Copy the contract and set up the test file",
        body: ["Reuse the `piggybank` project from Module 2. Add the shared fixtures: a labeled user, a lock constant, a deposit helper and `receive()` so the test contract can be paid."],
        snippets: [{ lang: "solidity", file: "test/PiggyBank.t.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {PiggyBank} from "../src/PiggyBank.sol";

contract PiggyBankTest is Test {
    PiggyBank internal bank;
    address internal alice = makeAddr("alice");
    uint256 internal constant LOCK = 1 days;

    function setUp() public {
        bank = new PiggyBank(LOCK);
        vm.deal(alice, 10 ether);
    }

    receive() external payable {}

    function _deposit(address from, uint256 amount) internal {
        vm.prank(from);
        (bool ok, ) = address(bank).call{value: amount}("");
        assertTrue(ok, "deposit failed");
    }
}`, highlight: [17, 19, 20, 21, 22, 23] }],
      },
      {
        title: "Happy-path tests",
        body: ["Add these inside the contract. Notice `expectEmit(address(bank))` checks every topic and the data and the emitter, which is the strictest form."],
        snippets: [{ lang: "solidity", file: "test/PiggyBank.t.sol", code: `    function test_OwnerIsDeployer() public view {
        assertEq(bank.owner(), address(this));
    }

    function test_UnlockTimeIsDeployPlusLock() public view {
        assertEq(bank.unlockTime(), block.timestamp + LOCK);
    }

    function test_DepositEmitsEvent() public {
        vm.expectEmit(address(bank));
        emit PiggyBank.Deposited(alice, 1 ether);
        _deposit(alice, 1 ether);
        assertEq(address(bank).balance, 1 ether);
    }

    function test_WithdrawAfterUnlock() public {
        _deposit(alice, 3 ether);
        vm.warp(bank.unlockTime());
        uint256 before = address(this).balance;

        vm.expectEmit(address(bank));
        emit PiggyBank.Withdrawn(3 ether);
        bank.withdraw();

        assertEq(address(bank).balance, 0);
        assertEq(address(this).balance - before, 3 ether);
    }

    function test_TimeLeftCountsDown() public {
        assertEq(bank.timeLeft(), LOCK);
        vm.warp(block.timestamp + 100);
        assertEq(bank.timeLeft(), LOCK - 100);
        vm.warp(bank.unlockTime());
        assertEq(bank.timeLeft(), 0);
    }` }],
      },
      {
        title: "Revert tests",
        body: ["Each custom error deserves a test. For errors with arguments, encode the full revert data. To hit `TransferFailed`, deploy the bank from a contract that **cannot** receive ETH."],
        snippets: [{ lang: "solidity", file: "test/PiggyBank.t.sol", code: `    function test_RevertWhen_NotOwnerWithdraws() public {
        vm.warp(bank.unlockTime());
        vm.prank(alice);
        vm.expectRevert(PiggyBank.NotOwner.selector);
        bank.withdraw();
    }

    function test_RevertWhen_StillLocked() public {
        uint256 unlock = bank.unlockTime();
        vm.expectRevert(abi.encodeWithSelector(PiggyBank.StillLocked.selector, unlock));
        bank.withdraw();
    }

    function test_RevertWhen_OwnerCannotReceive() public {
        NoReceive deployer = new NoReceive();
        PiggyBank locked = deployer.deploy(0);
        vm.deal(address(locked), 1 ether);
        vm.expectRevert(PiggyBank.TransferFailed.selector);
        deployer.pull(locked);
    }
}

contract NoReceive {
    function deploy(uint256 lock) external returns (PiggyBank) {
        return new PiggyBank(lock);
    }

    function pull(PiggyBank bank) external {
        bank.withdraw();
    }
}`, highlight: [14, 15, 16, 17, 18, 19] }],
        expect: "`forge test` shows 8 passing tests.",
      },
      {
        title: "Fuzz the deposit amount",
        body: ["Add the fuzz test from lesson 3. Then make it fail on purpose: change `bound(amount, 1, …)` to allow 0 and read the counterexample Foundry shrinks for you."],
        snippets: [{ lang: "solidity", file: "test/PiggyBank.t.sol", code: `    function testFuzz_AnyDepositIsWithdrawable(uint256 amount) public {
        amount = bound(amount, 1, 1_000_000 ether);
        vm.deal(alice, amount);
        _deposit(alice, amount);
        vm.warp(bank.unlockTime());
        uint256 before = address(this).balance;
        bank.withdraw();
        assertEq(address(this).balance - before, amount);
    }

    function testFuzz_NonOwnerAlwaysReverts(address caller) public {
        vm.assume(caller != address(this));
        vm.warp(bank.unlockTime());
        vm.prank(caller);
        vm.expectRevert(PiggyBank.NotOwner.selector);
        bank.withdraw();
    }` }, { lang: "bash", file: "terminal", code: `forge test --mt testFuzz -vv` }],
        expect: "`(runs: 1000, μ: …, ~: …)` for both fuzz tests.",
      },
      {
        title: "Invariant: the bank's balance equals the sum of deposits",
        body: ["Create the handler from lesson 3 in `test/invariant/Handler.sol`, then the invariant suite. The owner never withdraws in this handler, so the balance must equal the ghost total after any sequence."],
        snippets: [{ lang: "solidity", file: "test/invariant/PiggyBank.invariant.t.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {PiggyBank} from "../../src/PiggyBank.sol";
import {Handler} from "./Handler.sol";

contract PiggyBankInvariants is Test {
    PiggyBank internal bank;
    Handler internal handler;

    function setUp() public {
        bank = new PiggyBank(30 days);
        handler = new Handler(bank);
        targetContract(address(handler));
    }

    function invariant_BalanceEqualsDeposits() public view {
        assertEq(address(bank).balance, handler.ghostDeposited());
    }

    function invariant_OwnerNeverChanges() public view {
        assertEq(bank.owner(), address(this));
    }
}`, highlight: [15, 18, 19] }],
        expect: "`[PASS] invariant_BalanceEqualsDeposits() (runs: 256, calls: 12800, reverts: 0)`",
      },
      {
        title: "Coverage and gas snapshot",
        body: ["Aim for 100% line and branch coverage on `src/`. Commit `.gas-snapshot` so every PR shows gas diffs, which reviewers love."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge coverage --no-match-coverage "(test|script)"
forge test --gas-report
forge snapshot
forge snapshot --diff` }],
        expect: "100% lines, statements, branches and functions for `src/PiggyBank.sol`.",
      },
      {
        title: "Fork test",
        body: ["Add a mainnet RPC URL (Alchemy gives one on the same key) and the USDC fork test from lesson 4. The first run is slow while state is fetched. After that it is cached in `~/.foundry/cache`."],
        snippets: [{ lang: "bash", file: "terminal", code: `export MAINNET_RPC_URL="https://eth-mainnet.g.alchemy.com/v2/<key>"
forge test --mc ForkTest -vv` }],
      },
      {
        title: "Script, broadcast and verify",
        body: ["Add the deploy script from lesson 4. Dry-run it first without `--broadcast`, then broadcast to Sepolia and verify in one go. Commit the `broadcast/` folder (minus `dry-run`) so the deployment is auditable."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge script script/DeployPiggyBank.s.sol --rpc-url sepolia --account dev --sender $DEV

LOCK_SECONDS=600 forge script script/DeployPiggyBank.s.sol \\
  --rpc-url sepolia --account dev --sender $DEV --broadcast --verify

jq '.transactions[0].contractAddress' broadcast/DeployPiggyBank.s.sol/11155111/run-latest.json` }],
        expect: "The script logs the address, Etherscan shows **Verified**, and `jq` prints the same address.",
      },
      {
        title: "Add CI",
        body: ["A GitHub Action that runs fmt, build and tests on each PR. Clients and auditors check for this before anything else."],
        snippets: [{ lang: "yaml", file: ".github/workflows/test.yml", code: `name: test
on: [push, pull_request]
jobs:
  forge:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          submodules: recursive
      - uses: foundry-rs/foundry-toolchain@v1
      - run: forge fmt --check
      - run: forge build --sizes
      - run: forge test -vvv
        env:
          FOUNDRY_PROFILE: ci` }],
      },
    ],
    challenges: [
      "Add a `withdraw` action to the Handler that only the owner can call after warping. Update the ghost variable and keep the invariant green.",
      "Write a test proving that a contract sending ETH via `selfdestruct` (forced ETH) still allows withdrawal. Why can't `receive()` block it?",
      "Replace `vm.expectEmit(address(bank))` with the 4-bool form and deliberately check fewer topics. When would you want that?",
      "Get mutation testing running (e.g. Gambit or vertigo-rs) and kill every surviving mutant with a new test.",
    ],
  },
  exam: [
    { q: "How often does `setUp()` run?", options: ["Once per test file", "Before every test function", "Only for fuzz tests", "Only when you call it"], answer: 1, why: "Each test runs against fresh state produced by setUp(), like beforeEach in Jest." },
    { q: "Your test contract owns PiggyBank and `withdraw()` fails with TransferFailed. The likely cause?", options: ["vm.warp was not called", "The test contract has no receive() function", "The fuzz runs are too low", "forge-std is outdated"], answer: 1, why: "withdraw sends ETH to the owner. Without receive() the test contract rejects it and `call` returns false." },
    { q: "Why prefer `bound()` over `vm.assume()` in fuzz tests?", options: ["bound is faster to type", "assume discards inputs and can make the fuzzer give up; bound maps every input into range", "assume is deprecated", "bound adds coverage"], answer: 1, why: "Rejected runs waste the budget, and too many rejections fail the test. bound keeps every run useful." },
    { q: "What is a ghost variable in invariant testing?", options: ["A storage slot that was deleted", "A value tracked in the handler to compute the expected state independently", "A variable only visible in traces", "An unused import"], answer: 1, why: "Ghost variables mirror what the system should hold (e.g. the total deposited) so invariants can compare against it." },
    { q: "Which command shows full call traces, including setUp?", options: ["forge test -v", "forge test -vv", "forge test -vvvv", "forge test --trace"], answer: 2, why: "-vvvv prints traces for all tests, including setup. -vvv prints traces for failing tests only." },
    { q: "Why pin a block number in `vm.createSelectFork`?", options: ["It is required", "Deterministic results and RPC responses cached locally", "It makes the fork writeable", "To pay less gas"], answer: 1, why: "A pinned block gives the same state every run, and Foundry caches the fetched state, so tests are fast and reproducible." },
    { q: "Where does forge record the addresses from a broadcast deploy?", options: ["out/", "cache/", "broadcast/<Script>/<chainId>/run-latest.json", "foundry.toml"], answer: 2, why: "run-latest.json holds tx hashes, receipts and contract addresses for each script run, per chain." },
    { q: "What does `vm.expectRevert(abi.encodeWithSelector(E.selector, x))` check that `vm.expectRevert(E.selector)` doesn't?", options: ["Nothing", "The error's arguments as well as its selector", "The gas used", "That the revert came from the right contract"], answer: 1, why: "Passing only the selector matches the error name. Passing the full encoding also matches the argument values." },
  ],
  interview: [
    { q: "How do you test smart contracts?", a: "In Foundry, in Solidity. Unit tests for each function and each revert path using pranks, deals and warps. Fuzz tests for input ranges with bound. Invariant tests through a handler with ghost variables to assert system properties like solvency and conservation across random call sequences. Fork tests against real protocols at a pinned block. I track coverage and gas snapshots in CI, and for anything holding real value I add static analysis with Slither and an external review." },
    { q: "What is the difference between fuzz and invariant testing?", a: "A fuzz test randomizes the inputs of a single test function and checks its assertions. An invariant test randomizes sequences of calls across target contracts, up to a configured depth, and checks global properties after every call. It catches bugs that only appear from specific orderings, like deposit, then warp, then partial withdraw, then deposit." },
    { q: "How do you deploy a contract safely to production?", a: "With a scripted, reproducible deploy: a forge script that I first simulate, then broadcast from a hardware wallet or encrypted keystore, never a raw key in env. I verify the source on the explorer in the same step, commit the broadcast artifacts, transfer ownership to a multisig immediately, and run a post-deploy check script that reads back owner, parameters and addresses." },
    { q: "Why are fork tests valuable?", a: "They let me test integration with real deployed contracts (USDC's quirks, Chainlink feed decimals, Uniswap pool behaviour) without writing mocks that encode my own assumptions. With `deal` I can fund any account, and pinning a block keeps it deterministic. Mocks still help for unit tests, but fork tests catch the 'my mock was wrong' class of bugs." },
  ],
  checkpoint: "At least 10 green tests (unit, fuzz, invariant, fork), 100% coverage on `src/`, a gas snapshot in git, CI passing, and a script-deployed, verified PiggyBank on Sepolia.",
};
