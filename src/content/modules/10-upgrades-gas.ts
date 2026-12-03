import type { Module } from "../types";

export const upgrades: Module = {
  slug: "upgrades-gas",
  phase: "products",
  title: "Upgradeable contracts and gas optimization",
  tagline: "How proxies let deployed code change, the storage rules that keep upgrades safe, and the gas techniques reviewers look for.",
  hours: "6–8 hrs",
  outcomes: [
    "Explain `delegatecall` and why proxy storage lives in the proxy",
    "Choose between Transparent, UUPS and Beacon proxies",
    "Use ERC-7201 namespaced storage, initializers and `reinitializer`",
    "Deploy and upgrade with OpenZeppelin Foundry Upgrades, with layout validation",
    "Apply the gas optimizations that matter, and measure them",
    "Explain what upgradeability means for user trust (timelocks, multisigs)",
  ],
  lessons: [
    {
      slug: "proxies-delegatecall",
      title: "Proxies and delegatecall",
      minutes: 18,
      summary: "Code is immutable, so separate the address users hold from the code that runs.",
      blocks: [
        { kind: "p", text: "`delegatecall` runs **another contract's code in the caller's context**: same storage, same `msg.sender`, same `msg.value`. A proxy stores all state and forwards every call via `delegatecall` to an **implementation**. To upgrade, point the proxy at a new implementation. The address and state stay; the logic changes." },
        { kind: "code", snippet: { lang: "solidity", file: "MinimalProxy.sol", code: `fallback() external payable {
    address impl = StorageSlot.getAddressSlot(IMPLEMENTATION_SLOT).value;
    assembly {
        calldatacopy(0, 0, calldatasize())
        let ok := delegatecall(gas(), impl, 0, calldatasize(), 0, 0)
        returndatacopy(0, 0, returndatasize())
        switch ok
        case 0 { revert(0, returndatasize()) }
        default { return(0, returndatasize()) }
    }
}`, highlight: [5] } },
        { kind: "compare", left: "Pattern", right: "Trade-offs", rows: [
          ["Transparent (ERC-1967)", "Upgrade logic lives in the proxy and a ProxyAdmin. The admin can't call app functions. More gas per call"],
          ["**UUPS** (ERC-1822)", "Upgrade logic lives in the **implementation** (`upgradeToAndCall` + `_authorizeUpgrade`). Cheaper. Forget it in V2 and you're stuck forever. The default today"],
          ["Beacon", "Many proxies read their implementation from one beacon. Upgrade thousands of instances at once"],
          ["Diamond (ERC-2535)", "Many facets, one proxy. Powerful but complex. Avoid unless needed"],
        ] },
        { kind: "p", text: "**ERC-1967** fixes where the proxy keeps the implementation address: slot `keccak256(\"eip1967.proxy.implementation\") - 1`. That pseudo-random slot can't collide with normal variables, and explorers use it to show 'Read as Proxy'." },
        { kind: "callout", tone: "warn", title: "Upgradeable means trusted", text: "Whoever controls the upgrade can replace all logic, including draining funds. Users and auditors will ask who holds that power. Production answer: a **Safe multisig** behind a **TimelockController** (e.g. 48h), so users can exit before a malicious upgrade lands. Or no upgradeability at all." },
      ],
    },
    {
      slug: "storage-layout",
      title: "Storage layout and initializers",
      minutes: 18,
      summary: "The two rules that, if broken, corrupt every user's data on upgrade.",
      blocks: [
        { kind: "p", text: "The proxy's storage is interpreted by whatever implementation is current. If V2 declares variables in a different order than V1, `balances` may now read what used to be `owner`. Rule one: **never reorder, remove or change the type of existing variables. Only append.**" },
        { kind: "code", snippet: { lang: "diff", file: "layout.diff", code: `  contract V1 {
      address owner;
      mapping(address => uint256) balances;
  }
  contract V2 {
+     uint256 feeBps;
      address owner;
      mapping(address => uint256) balances;
  }` } },
        { kind: "p", text: "The V2 above is broken: `feeBps` now occupies slot 0, where `owner` lives. **ERC-7201 namespaced storage** (used by OpenZeppelin v5 upgradeable contracts) removes most of this risk. Put all state in a struct stored at a hashed slot unique to the contract, so inheritance changes can't shift it." },
        { kind: "code", snippet: { lang: "solidity", file: "namespaced.sol", code: `/// @custom:storage-location erc7201:web3learning.savings
struct SavingsStorage {
    mapping(address => uint256) balances;
    uint256 total;
}

bytes32 private constant SAVINGS_LOCATION = 0x7bcea20241380e6e41630ed3f82fcc80b5aa0093016338e76501b21d16c0a600;

function _s() private pure returns (SavingsStorage storage $) {
    assembly {
        $.slot := SAVINGS_LOCATION
    }
}`, highlight: [1, 7, 11] } },
        { kind: "p", text: "Compute the location with `cast index-erc7201 web3learning.savings`. The `@custom:storage-location` NatSpec annotation is required: OpenZeppelin's validator reads it to check layouts between versions." },
        { kind: "h", text: "Initializers replace constructors" },
        { kind: "list", items: [
          "A constructor runs in the **implementation's** context, so its writes never reach the proxy. Use `initialize()` with the `initializer` modifier, called atomically at proxy deploy.",
          "Call `_disableInitializers()` in the implementation's constructor, so nobody can initialize the bare implementation and (for UUPS) upgrade or brick it.",
          "V2 setup goes in `initializeV2() reinitializer(2)`, called via `upgradeToAndCall`.",
          "Immutables live in bytecode and are allowed but must be flagged (`@custom:oz-upgrades-unsafe-allow`). Each implementation can have different values.",
        ] },
      ],
    },
    {
      slug: "upgrade-workflow",
      title: "The safe upgrade workflow",
      minutes: 14,
      summary: "Validate the layout, test the upgrade on a fork, propose through governance.",
      blocks: [
        { kind: "list", ordered: true, items: [
          "Write V2 with `/// @custom:oz-upgrades-from SavingsV1` so the plugin knows what to compare against.",
          "Run validation: the plugin fails the build on layout conflicts, missing `_authorizeUpgrade`, constructors or `selfdestruct`.",
          "**Fork test the upgrade** against the real deployed proxy: upgrade in the test, then assert every pre-existing user's state is unchanged and new features work.",
          "Deploy the new implementation (anyone can), then **propose** `upgradeToAndCall` through the multisig/timelock.",
          "After execution, run a post-upgrade check script, verify the implementation on Etherscan, and announce.",
        ] },
        { kind: "code", snippet: { lang: "solidity", file: "script/Upgrade.s.sol", code: `import {Upgrades} from "openzeppelin-foundry-upgrades/Upgrades.sol";

contract UpgradeSavings is Script {
    function run() external {
        address proxy = vm.envAddress("SAVINGS_PROXY");
        vm.startBroadcast();
        Upgrades.upgradeProxy(proxy, "SavingsV2.sol", abi.encodeCall(SavingsV2.initializeV2, (50)));
        vm.stopBroadcast();
    }
}` } },
      ],
    },
    {
      slug: "gas-optimization",
      title: "Gas optimization that matters",
      minutes: 20,
      summary: "Storage is everything. Optimize writes first, measure everything, and don't trade away readability for 20 gas.",
      blocks: [
        { kind: "terms", items: [
          ["SSTORE 0 → non-zero", "~22,100 gas (20,000 + cold access)"],
          ["SSTORE non-zero → non-zero", "~5,000 (2,900 if warm)"],
          ["SLOAD cold / warm", "2,100 / 100"],
          ["LOG with 2 topics, 32B data", "~1,400. Events are much cheaper than storage"],
          ["Calldata byte", "16 (non-zero) / 4 (zero). This dominates L2 costs"],
          ["TSTORE/TLOAD (EIP-1153)", "100. Transient, cleared after the tx"],
        ] },
        { kind: "code", snippet: { lang: "diff", file: "Rewards.sol", code: `- struct User { uint256 amount; bool active; uint256 lastClaim; address referrer; }
+ struct User { uint128 amount; uint64 lastClaim; bool active; address referrer; }

- function claimAll(uint256[] memory ids) public {
-     for (uint256 i = 0; i < ids.length; i++) {
-         require(users[msg.sender].active, "User is not active");
-         total += rewards[ids[i]];
-     }
- }
+ function claimAll(uint256[] calldata ids) external {
+     if (!users[msg.sender].active) revert Inactive();
+     uint256 sum;
+     uint256 len = ids.length;
+     for (uint256 i; i < len; ) {
+         sum += rewards[ids[i]];
+         unchecked { ++i; }
+     }
+     total += sum;
+ }`, highlight: [2, 10, 11, 12, 16, 18] } },
        { kind: "list", items: [
          "**Pack** structs: four slots → two. Order fields by size.",
          "**Cache** storage in memory and write once (`total += sum` outside the loop).",
          "**Hoist** invariant checks out of loops. `calldata` for read-only arrays. Custom errors.",
          "`unchecked { ++i; }`: safe when bounded by `len`. (Recent compilers do this automatically for simple loops, so measure.)",
          "**immutable / constant** for config. **Events** instead of storage for data only off-chain readers need.",
          "Don't: inline assembly for tiny gains, unreadable bit tricks in business logic, or removing safety checks. Auditors cost more than gas.",
        ] },
        { kind: "callout", tone: "bridge", title: "Profile before you optimize", text: "Same as backend performance work. `forge snapshot --diff` is your benchmark, and `forge test --gas-report` is your profiler. On L2s, execution is cheap and **calldata** (L1 data) dominates, so shrink inputs (packed args, fewer params) rather than micro-optimizing opcodes." },
      ],
    },
  ],
  lab: {
    title: "Upgrade a live contract without losing state",
    intro: "Deploy `SavingsV1` behind a UUPS proxy with OpenZeppelin Foundry Upgrades, use it, then upgrade to `SavingsV2` (adds a withdrawal fee) and prove all balances survived. Finish by optimizing a gas-hungry contract and committing the snapshot diff.",
    repo: "web3-learning/10-upgrades",
    steps: [
      {
        title: "Install the upgrades toolchain",
        body: ["The plugin validates layouts by running OpenZeppelin's upgrades-core through FFI, so it needs build info and storage layout output, plus Node."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge init upgrades && cd upgrades && rm -rf src/* test/* script/*
forge install OpenZeppelin/openzeppelin-contracts OpenZeppelin/openzeppelin-contracts-upgradeable OpenZeppelin/openzeppelin-foundry-upgrades
cat > remappings.txt <<'EOF'
@openzeppelin/contracts/=lib/openzeppelin-contracts/contracts/
@openzeppelin/contracts-upgradeable/=lib/openzeppelin-contracts-upgradeable/contracts/
EOF` }, { lang: "toml", file: "foundry.toml", code: `[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc_version = "0.8.28"
ffi = true
ast = true
build_info = true
extra_output = ["storageLayout"]` }],
      },
      {
        title: "SavingsV1 with namespaced storage",
        body: ["Users deposit and withdraw ETH. All state is in an ERC-7201 struct. The two NatSpec annotations are read by the validator, so they are required, not decoration."],
        snippets: [{ lang: "solidity", file: "src/SavingsV1.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

contract SavingsV1 is Initializable, OwnableUpgradeable, UUPSUpgradeable {
    /// @custom:storage-location erc7201:web3learning.savings
    struct SavingsStorage {
        mapping(address => uint256) balances;
        uint256 total;
    }

    bytes32 private constant SAVINGS_LOCATION = 0x7bcea20241380e6e41630ed3f82fcc80b5aa0093016338e76501b21d16c0a600;

    error Insufficient();
    error TransferFailed();

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address owner_) external initializer {
        __Ownable_init(owner_);
    }

    function deposit() external payable {
        SavingsStorage storage $ = _s();
        $.balances[msg.sender] += msg.value;
        $.total += msg.value;
    }

    function withdraw(uint256 amount) external virtual {
        SavingsStorage storage $ = _s();
        if ($.balances[msg.sender] < amount) revert Insufficient();
        $.balances[msg.sender] -= amount;
        $.total -= amount;
        (bool ok, ) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }

    function balanceOf(address user) external view returns (uint256) {
        return _s().balances[user];
    }

    function total() external view returns (uint256) {
        return _s().total;
    }

    function _s() internal pure returns (SavingsStorage storage $) {
        assembly {
            $.slot := SAVINGS_LOCATION
        }
    }

    function _authorizeUpgrade(address) internal override onlyOwner {}
}`, highlight: [9, 15, 20, 21, 22, 23, 61] }],
      },
      {
        title: "SavingsV2: append, don't reorder",
        body: ["V2 inherits V1, adds a separate namespace for new state, a `reinitializer(2)` and a fee on withdraw. Nothing in V1's struct moves."],
        snippets: [{ lang: "solidity", file: "src/SavingsV2.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SavingsV1} from "./SavingsV1.sol";

/// @custom:oz-upgrades-from SavingsV1
contract SavingsV2 is SavingsV1 {
    /// @custom:storage-location erc7201:web3learning.savings.v2
    struct FeeStorage {
        uint256 feeBps;
        uint256 collected;
    }

    bytes32 private constant FEE_LOCATION = 0x41ef3e16e08551d5552b02e3526c96a427d8f5d655dac2ad6f91072b09826900;

    error FeeTooHigh();

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initializeV2(uint256 feeBps) external reinitializer(2) {
        if (feeBps > 500) revert FeeTooHigh();
        _f().feeBps = feeBps;
    }

    function withdraw(uint256 amount) external override {
        SavingsStorage storage $ = _s();
        if ($.balances[msg.sender] < amount) revert Insufficient();
        uint256 fee = (amount * _f().feeBps) / 10_000;
        $.balances[msg.sender] -= amount;
        $.total -= amount;
        _f().collected += fee;
        (bool ok, ) = msg.sender.call{value: amount - fee}("");
        if (!ok) revert TransferFailed();
    }

    function feeBps() external view returns (uint256) {
        return _f().feeBps;
    }

    function version() external pure returns (uint256) {
        return 2;
    }

    function _f() private pure returns (FeeStorage storage $) {
        assembly {
            $.slot := FEE_LOCATION
        }
    }
}`, highlight: [6, 14, 23] }],
        expect: "`forge build` passes, and `cast index-erc7201 web3learning.savings.v2` prints the same value as `FEE_LOCATION`.",
      },
      {
        title: "Prove the upgrade preserves state",
        body: ["The core test of this module: deposit under V1, upgrade, and assert the old balances and the proxy address are untouched while V2 behaviour applies. Run `forge clean` first, since the plugin needs fresh build info."],
        snippets: [{ lang: "solidity", file: "test/Upgrade.t.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {Upgrades} from "openzeppelin-foundry-upgrades/Upgrades.sol";
import {SavingsV1} from "../src/SavingsV1.sol";
import {SavingsV2} from "../src/SavingsV2.sol";

contract UpgradeTest is Test {
    address proxy;
    address alice = makeAddr("alice");

    function setUp() public {
        proxy = Upgrades.deployUUPSProxy("SavingsV1.sol", abi.encodeCall(SavingsV1.initialize, (address(this))));
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        SavingsV1(proxy).deposit{value: 4 ether}();
    }

    function test_UpgradeKeepsBalances() public {
        address implBefore = Upgrades.getImplementationAddress(proxy);
        Upgrades.upgradeProxy(proxy, "SavingsV2.sol", abi.encodeCall(SavingsV2.initializeV2, (100)));

        assertTrue(Upgrades.getImplementationAddress(proxy) != implBefore);
        assertEq(SavingsV2(proxy).balanceOf(alice), 4 ether);
        assertEq(SavingsV2(proxy).total(), 4 ether);
        assertEq(SavingsV2(proxy).version(), 2);

        uint256 before = alice.balance;
        vm.prank(alice);
        SavingsV2(proxy).withdraw(1 ether);
        assertEq(alice.balance - before, 0.99 ether);
    }

    function test_RevertWhen_StrangerUpgrades() public {
        address impl = address(new SavingsV2());
        vm.prank(alice);
        vm.expectRevert();
        SavingsV1(proxy).upgradeToAndCall(impl, "");
    }

    function test_RevertWhen_ImplementationInitialized() public {
        SavingsV1 impl = new SavingsV1();
        vm.expectRevert();
        impl.initialize(alice);
    }
}`, highlight: [14, 22, 25, 26] }, { lang: "bash", file: "terminal", code: `forge clean && forge test -vv` }],
        expect: "3 passing tests. Now move `uint256 total` above `balances` in V1's struct, rerun, and watch the plugin reject the layout.",
      },
      {
        title: "Deploy V1, use it, upgrade on Sepolia",
        body: ["Write `script/DeploySavings.s.sol` using `Upgrades.deployUUPSProxy` (same call as in the test), deposit from MetaMask, then run the upgrade script from lesson 3. On Etherscan, mark the proxy with **More Options → Is this a proxy?** so the Read/Write as Proxy tabs appear."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge clean
forge script script/DeploySavings.s.sol --rpc-url sepolia --account dev --sender $DEV --broadcast --verify
export SAVINGS_PROXY=<proxy address>
cast send $SAVINGS_PROXY "deposit()" --value 0.01ether --account dev --rpc-url sepolia
forge script script/UpgradeSavings.s.sol --rpc-url sepolia --account dev --sender $DEV --broadcast --verify
cast call $SAVINGS_PROXY "version()(uint256)" --rpc-url sepolia
cast call $SAVINGS_PROXY "balanceOf(address)(uint256)" $DEV --rpc-url sepolia` }],
        expect: "`version()` returns 2 and your 0.01 ETH balance is unchanged.",
      },
      {
        title: "Gas optimization exercise",
        body: ["Paste the 'before' version of `Rewards.sol` from lesson 4 into `src/`, write tests for `claimAll` with 10 ids, snapshot, apply each optimization one at a time, and snapshot again. Record each change's saving in a table in the README."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge snapshot --snap .gas-before
forge snapshot --diff .gas-before
forge inspect Rewards storageLayout` }],
        expect: "A README table with rows like 'struct packing: −40k gas on first write' and 'cache total in loop: −2.1k per id'.",
      },
    ],
    challenges: [
      "Transfer the proxy's ownership to a TimelockController (24h delay) controlled by a Safe on Sepolia, and execute an upgrade through it.",
      "Write a V3 that forgets to override `_authorizeUpgrade` correctly (e.g. no access control). Show how anyone can now take over, then show how the plugin or a test would catch it.",
      "Convert PiggyBank into a Beacon proxy factory that deploys one cheap proxy per user, and upgrade all of them with one transaction.",
      "Port `claimAll`'s hot loop to use transient storage for a reentrancy lock and compare gas with the OZ storage-based guard.",
    ],
  },
  exam: [
    { q: "In a proxy setup, where is the contract's state stored?", options: ["In the implementation", "In the proxy, because of delegatecall", "In both, synchronized", "Off-chain"], answer: 1, why: "delegatecall executes implementation code against the caller's (proxy's) storage." },
    { q: "What's the main risk of UUPS compared with Transparent proxies?", options: ["Higher gas per call", "If an upgrade removes or breaks the upgrade function, the proxy can never be upgraded again", "It can't be verified", "It needs a ProxyAdmin"], answer: 1, why: "In UUPS the upgrade logic lives in the implementation, so a bad implementation can brick upgradeability." },
    { q: "Which change to an upgradeable contract's storage is safe?", options: ["Reordering variables", "Changing uint256 to uint128", "Appending new variables at the end, or using a new namespace", "Removing an unused variable"], answer: 2, why: "Existing slot positions must stay identical. Only appending (or new ERC-7201 namespaces) is safe." },
    { q: "Why call `_disableInitializers()` in an implementation's constructor?", options: ["To save gas", "So nobody can initialize and take control of the bare implementation", "It's required by Solidity", "To enable reinitializers"], answer: 1, why: "An uninitialized implementation can be initialized by an attacker, which for UUPS has enabled bricking and takeover attacks." },
    { q: "How do you run setup logic for V2 of an upgradeable contract?", options: ["A constructor", "initialize() again", "A reinitializer(2) function called via upgradeToAndCall", "A fallback function"], answer: 2, why: "reinitializer(n) allows one-time initialization per version, atomically with the upgrade." },
    { q: "What does ERC-7201 namespaced storage provide?", options: ["Cheaper SSTORE", "State in a struct at a hashed slot, isolating layouts from inheritance changes", "Encrypted storage", "Cross-chain storage"], answer: 1, why: "Each namespace lives at its own pseudo-random slot, so adding parents or reordering inheritance can't shift it." },
    { q: "Which is typically the largest single gas cost in a function?", options: ["ADD opcodes", "Writing a new non-zero storage slot", "Emitting an event", "Reading calldata"], answer: 1, why: "A fresh SSTORE costs about 22,100 gas, orders of magnitude more than arithmetic." },
    { q: "On an L2 rollup, what usually dominates transaction cost?", options: ["Execution opcodes", "L1 data cost for the transaction's calldata", "Event topics", "Contract size"], answer: 1, why: "L2 execution is cheap. Posting the tx data to L1 (as blobs) is the main cost, so smaller calldata saves the most." },
  ],
  interview: [
    { q: "How do upgradeable contracts work?", a: "Users interact with a proxy that holds all state and delegatecalls every call to an implementation contract. Because delegatecall runs the implementation's code in the proxy's storage context, pointing the proxy at a new implementation changes logic while keeping address and state. The implementation address sits in the ERC-1967 slot. With UUPS the upgrade function lives in the implementation and is guarded by _authorizeUpgrade. Constructors are replaced by initializers, and the implementation disables its own initializers." },
    { q: "What can go wrong in an upgrade, and how do you prevent it?", a: "Storage collisions from reordering or retyping variables, which I prevent with ERC-7201 namespaces, append-only changes, and the OpenZeppelin plugin's layout validation. Uninitialized implementations, prevented with _disableInitializers. Losing upgradeability in UUPS by breaking _authorizeUpgrade. Missing reinitialization. And governance risk. I fork-test every upgrade against the live proxy asserting existing state, and route upgrades through a multisig with a timelock." },
    { q: "When would you advise a client NOT to make a contract upgradeable?", a: "When trust minimization is the product: tokens, simple vaults, anything where users should be certain the rules can't change. Also when the team can't operate a multisig and timelock properly. Immutable contracts with a migration path (deploy V2, users opt in) are simpler to audit and to trust. Upgradeability fits complex evolving protocols early in life, ideally with a plan to remove admin powers later." },
    { q: "How do you approach gas optimization?", a: "Measure first with gas reports and snapshots. Focus on storage: pack structs, use immutables and constants, cache storage reads, write once after loops, and prefer events for data only indexers need. Then calldata for external params, custom errors, and bounded unchecked loop increments. On L2s, minimize calldata. I don't sacrifice readability or safety checks for marginal gains, since audit cost and risk outweigh a few hundred gas." },
  ],
  checkpoint: "SavingsV1 is upgraded to V2 on Sepolia with balances intact and proven by tests, the plugin catches a deliberate layout break, and your README has a measured gas optimization table.",
};
