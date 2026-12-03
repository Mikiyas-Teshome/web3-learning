import type { Module } from "../types";

export const erc20: Module = {
  slug: "erc20-tokens",
  phase: "tokens",
  title: "ERC-20 tokens, from scratch",
  tagline: "Build a token by hand, then with OpenZeppelin, and understand balances, allowances, decimals and permit well enough to integrate any token safely.",
  hours: "6–8 hrs",
  outcomes: [
    "Implement the full ERC-20 interface from memory, with events and edge cases",
    "Explain the approve → transferFrom flow and its UX and security trade-offs",
    "Sign and verify an EIP-2612 `permit` for a gasless approval",
    "Handle decimals correctly in Solidity math and in the UI (`parseUnits`/`formatUnits`)",
    "Integrate 'weird' tokens (USDT, fee-on-transfer) safely with `SafeERC20`",
    "Run one shared test suite against two implementations and compare gas",
  ],
  lessons: [
    {
      slug: "erc20-standard",
      title: "A token is just a mapping",
      minutes: 16,
      summary: "There are no coins in your wallet, only a row in a contract's balance table.",
      blocks: [
        { kind: "p", text: "An ERC-20 token is a contract holding a `mapping(address => uint256) balanceOf`. 'Sending tokens' is calling `transfer(to, amount)`, which subtracts from your row and adds to theirs. Your wallet just asks the contract `balanceOf(you)` and displays the number using `decimals`." },
        { kind: "callout", tone: "bridge", title: "Think: a ledger table with a public API", text: "Picture a `balances(address PK, amount NUMERIC)` table with a stored procedure `transfer` that checks `amount <= balance` inside one transaction. ERC-20 is that, plus a standard interface so every wallet, DEX and indexer can talk to every token without custom code." },
        { kind: "code", snippet: { lang: "solidity", file: "IERC20.sol", code: `interface IERC20 {
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 value) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value) external returns (bool);
}` } },
        { kind: "list", items: [
          "**Mint** emits `Transfer(address(0), to, amount)` and **burn** emits `Transfer(from, address(0), amount)`. Indexers rely on this to compute supply and holders.",
          "`name`, `symbol` and `decimals` are optional metadata, but everyone implements them.",
          "Functions return `bool`. Some old tokens (USDT on mainnet) return nothing, which breaks naive callers. More on this in lesson 4.",
        ] },
        { kind: "callout", tone: "key", title: "Invariant to remember", text: "The sum of all `balanceOf` equals `totalSupply`. Every mint, burn and transfer must preserve it. That is your first invariant test in the lab." },
      ],
    },
    {
      slug: "allowances-and-permit",
      title: "Allowances, approve and permit",
      minutes: 20,
      summary: "How contracts pull your tokens, why it takes two transactions, and how signatures cut it to one.",
      blocks: [
        { kind: "p", text: "A contract can't see that you sent it tokens: `transfer` doesn't call the recipient. So DeFi uses a pull model. You **approve** a spender for an amount. Then the spender calls **transferFrom**(you, itself, amount) inside its own logic, such as a deposit, swap or purchase." },
        { kind: "code", snippet: { lang: "typescript", file: "deposit.ts", code: `const allowance = await publicClient.readContract({
  address: usdc, abi: erc20Abi, functionName: "allowance", args: [user, vault],
});

if (allowance < amount) {
  const approveHash = await walletClient.writeContract({
    address: usdc, abi: erc20Abi, functionName: "approve", args: [vault, amount],
  });
  await publicClient.waitForTransactionReceipt({ hash: approveHash });
}

const hash = await walletClient.writeContract({
  address: vault, abi: vaultAbi, functionName: "deposit", args: [amount],
});`, highlight: [5, 6, 7, 8, 9] } },
        { kind: "callout", tone: "warn", title: "Infinite approvals", text: "Many dApps request `approve(spender, type(uint256).max)` so users approve once. If that spender is ever exploited, every wallet that approved it can be drained, and this has happened repeatedly. Request exact amounts by default, offer 'unlimited' as an opt-in, and show users how to revoke (revoke.cash)." },
        { kind: "h", text: "EIP-2612 permit: approval by signature" },
        { kind: "p", text: "`permit(owner, spender, value, deadline, v, r, s)` sets an allowance from an **off-chain EIP-712 signature**. The user signs (free, no gas), and the spender submits the signature with the action in one transaction. The signed struct includes a per-owner **nonce** (no replay), a **deadline**, and a domain separator with the chainId and token address (no cross-chain or cross-contract replay)." },
        { kind: "code", snippet: { lang: "typescript", file: "permit.ts", code: `const nonce = await publicClient.readContract({ address: token, abi, functionName: "nonces", args: [owner] });
const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);

const signature = await walletClient.signTypedData({
  domain: { name: "Selam", version: "1", chainId: sepolia.id, verifyingContract: token },
  types: {
    Permit: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
      { name: "value", type: "uint256" },
      { name: "nonce", type: "uint256" },
      { name: "deadline", type: "uint256" },
    ],
  },
  primaryType: "Permit",
  message: { owner, spender: vault, value: amount, nonce, deadline },
});

const { r, s, v } = parseSignature(signature);`, highlight: [4, 5, 16] } },
        { kind: "callout", tone: "tip", title: "Permit2", text: "Not every token implements permit (USDT doesn't). Uniswap's **Permit2** contract is a universal approval layer: users approve Permit2 once per token, then sign per-app, time-boxed permits. Most modern DEX frontends use it." },
      ],
    },
    {
      slug: "decimals-and-math",
      title: "Decimals and fixed-point math",
      minutes: 16,
      summary: "There are no floats. Learn to scale, multiply then divide, and round in the protocol's favour.",
      blocks: [
        { kind: "p", text: "`decimals` is a display hint. A token with 18 decimals stores 1.5 tokens as `1_500_000_000_000_000_000`. USDC and USDT use **6**, WBTC uses **8**. Contracts must never assume 18." },
        { kind: "demo", id: "units" },
        { kind: "h", text: "Multiply before you divide" },
        { kind: "code", snippet: { lang: "solidity", file: "math.sol", code: `uint256 fee = amount / 10_000 * 30;
uint256 feeOk = amount * 30 / 10_000;
uint256 feeBest = Math.mulDiv(amount, 30, 10_000);

uint256 usdcOut = ethIn * ethPriceUsd8 / 1e8 / 1e12;`, highlight: [1, 2] } },
        { kind: "list", items: [
          "Line 1 truncates first: for `amount < 10_000` the fee is 0. **Always multiply first.**",
          "`Math.mulDiv` (OpenZeppelin) computes `a * b / c` with 512-bit intermediate precision, so it never overflows when the result fits.",
          "Converting 18-decimals ETH to 6-decimals USDC: divide by `10**(18-6)`. Write the decimals in variable names (`priceUsd8`, `amountWad`).",
          "**Round against the user, in favour of the protocol**: round shares minted down, assets required up. Rounding the wrong way is a classic drain vector (Module 8 vault inflation).",
        ] },
        { kind: "callout", tone: "bridge", title: "Same discipline as money in Postgres", text: "You already store cents as integers rather than floats. In the UI use viem's `parseUnits(input, decimals)` to go to bigint and `formatUnits(value, decimals)` to display. Keep everything `bigint` and never pass through `Number`, which loses precision past 2^53." },
      ],
    },
    {
      slug: "openzeppelin-weird-tokens",
      title: "OpenZeppelin and weird tokens",
      minutes: 16,
      summary: "Don't hand-roll production tokens, and don't trust any token to behave.",
      blocks: [
        { kind: "p", text: "OpenZeppelin Contracts v5 is the audited standard library. You inherit `ERC20` and add extensions: `ERC20Permit`, `ERC20Burnable`, `ERC20Capped`, `ERC20Pausable` and `ERC20Votes` (governance). Customize behaviour by overriding the single `_update(from, to, value)` hook, which every mint, burn and transfer passes through." },
        { kind: "code", snippet: { lang: "solidity", file: "src/SelamToken.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract SelamToken is ERC20, ERC20Permit, Ownable {
    uint256 public constant CAP = 1_000_000_000e18;

    error CapExceeded(uint256 requested, uint256 available);

    constructor(address initialOwner) ERC20("Selam", "SLM") ERC20Permit("Selam") Ownable(initialOwner) {
        _mint(initialOwner, 100_000_000e18);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        uint256 available = CAP - totalSupply();
        if (amount > available) revert CapExceeded(amount, available);
        _mint(to, amount);
    }
}` } },
        { kind: "h", text: "Integrating tokens you don't control" },
        { kind: "terms", items: [
          ["No return value", "USDT's `transfer` returns nothing, so `require(token.transfer(...))` reverts. Use `SafeERC20.safeTransfer`"],
          ["Fee-on-transfer", "Receiver gets less than `amount`. Measure `balanceAfter - balanceBefore`"],
          ["Rebasing (stETH)", "Balances change without transfers. Wrap them (wstETH) or use shares"],
          ["Blocklists / pausable", "USDC and USDT can freeze addresses. Your transfers may revert"],
          ["Approve race / non-zero", "USDT requires allowance to be 0 before setting a new non-zero value. `forceApprove` handles it"],
          ["Upgradeable", "USDC is a proxy, so its behaviour can change"],
        ] },
        { kind: "code", snippet: { lang: "solidity", file: "Vault.sol", code: `using SafeERC20 for IERC20;

function deposit(uint256 amount) external {
    uint256 before = asset.balanceOf(address(this));
    asset.safeTransferFrom(msg.sender, address(this), amount);
    uint256 received = asset.balanceOf(address(this)) - before;
    deposits[msg.sender] += received;
}`, highlight: [1, 4, 5, 6] } },
      ],
    },
  ],
  lab: {
    title: "Two tokens, one test suite",
    intro: "You write `ScratchToken` by hand, then `SelamToken` with OpenZeppelin, and run a **single abstract test suite** against both. Then you test permit with a real signature, compare gas, deploy, and add the token to MetaMask.",
    repo: "web3-learning/04-tokens",
    steps: [
      {
        title: "Project and OpenZeppelin",
        body: ["Install OpenZeppelin as a dependency and add a remapping so imports read like npm packages."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge init tokens && cd tokens && rm -rf src/* test/* script/*
forge install OpenZeppelin/openzeppelin-contracts
echo "@openzeppelin/=lib/openzeppelin-contracts/" > remappings.txt` }],
      },
      {
        title: "ScratchToken by hand",
        body: ["Every line matters. Note the infinite-allowance shortcut (`type(uint256).max` is never decremented, matching OpenZeppelin), and the `unchecked` blocks that are safe because of the checks right above them."],
        snippets: [{ lang: "solidity", file: "src/ScratchToken.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ScratchToken {
    string public name;
    string public symbol;
    uint8 public constant decimals = 18;
    uint256 public totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    error InsufficientBalance(uint256 balance, uint256 needed);
    error InsufficientAllowance(uint256 allowance, uint256 needed);
    error ZeroAddress();

    constructor(string memory name_, string memory symbol_, uint256 initialSupply) {
        name = name_;
        symbol = symbol_;
        _mint(msg.sender, initialSupply);
    }

    function transfer(address to, uint256 value) external returns (bool) {
        _transfer(msg.sender, to, value);
        return true;
    }

    function approve(address spender, uint256 value) external returns (bool) {
        if (spender == address(0)) revert ZeroAddress();
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    function transferFrom(address from, address to, uint256 value) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed != type(uint256).max) {
            if (allowed < value) revert InsufficientAllowance(allowed, value);
            unchecked {
                allowance[from][msg.sender] = allowed - value;
            }
        }
        _transfer(from, to, value);
        return true;
    }

    function _transfer(address from, address to, uint256 value) internal {
        if (to == address(0)) revert ZeroAddress();
        uint256 bal = balanceOf[from];
        if (bal < value) revert InsufficientBalance(bal, value);
        unchecked {
            balanceOf[from] = bal - value;
            balanceOf[to] += value;
        }
        emit Transfer(from, to, value);
    }

    function _mint(address to, uint256 value) internal {
        if (to == address(0)) revert ZeroAddress();
        totalSupply += value;
        unchecked {
            balanceOf[to] += value;
        }
        emit Transfer(address(0), to, value);
    }
}`, highlight: [40, 41, 42, 43, 44, 45, 46] }],
      },
      {
        title: "SelamToken with OpenZeppelin",
        body: ["Create `src/SelamToken.sol` exactly as in lesson 4. Then build both and compare bytecode size."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge build --sizes` }],
        expect: "Both compile. SelamToken is larger because of permit, EIP-712 and Ownable.",
      },
      {
        title: "Write the shared abstract suite",
        body: ["One abstract contract holds every behavioural test. Each implementation provides only a `_deploy()` override. This is how you prove two implementations are equivalent, and it's a pattern auditors appreciate."],
        snippets: [{ lang: "solidity", file: "test/ERC20Suite.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "forge-std/interfaces/IERC20.sol";

abstract contract ERC20Suite is Test {
    IERC20 internal token;
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");
    uint256 internal constant SUPPLY = 100_000_000e18;

    function _deploy() internal virtual returns (IERC20);

    function setUp() public virtual {
        token = _deploy();
    }

    function test_InitialSupplyToDeployer() public view {
        assertEq(token.totalSupply(), SUPPLY);
        assertEq(token.balanceOf(address(this)), SUPPLY);
    }

    function test_Transfer() public {
        vm.expectEmit(address(token));
        emit IERC20.Transfer(address(this), alice, 100e18);
        assertTrue(token.transfer(alice, 100e18));
        assertEq(token.balanceOf(alice), 100e18);
    }

    function test_RevertWhen_TransferExceedsBalance() public {
        vm.prank(alice);
        vm.expectRevert();
        token.transfer(bob, 1);
    }

    function test_ApproveAndTransferFrom() public {
        token.approve(alice, 50e18);
        vm.prank(alice);
        token.transferFrom(address(this), bob, 30e18);
        assertEq(token.balanceOf(bob), 30e18);
        assertEq(token.allowance(address(this), alice), 20e18);
    }

    function test_InfiniteAllowanceIsNotDecremented() public {
        token.approve(alice, type(uint256).max);
        vm.prank(alice);
        token.transferFrom(address(this), bob, 1e18);
        assertEq(token.allowance(address(this), alice), type(uint256).max);
    }

    function testFuzz_TransferConservesSupply(address to, uint256 amount) public {
        vm.assume(to != address(0) && to != address(this));
        amount = bound(amount, 0, SUPPLY);
        token.transfer(to, amount);
        assertEq(token.balanceOf(to) + token.balanceOf(address(this)), SUPPLY);
        assertEq(token.totalSupply(), SUPPLY);
    }
}` }],
      },
      {
        title: "Plug in both implementations",
        body: ["Two tiny test contracts. Run them together and see every inherited test execute twice."],
        snippets: [{ lang: "solidity", file: "test/Tokens.t.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "forge-std/interfaces/IERC20.sol";
import {ERC20Suite} from "./ERC20Suite.sol";
import {ScratchToken} from "../src/ScratchToken.sol";
import {SelamToken} from "../src/SelamToken.sol";

contract ScratchTokenTest is ERC20Suite {
    function _deploy() internal override returns (IERC20) {
        return IERC20(address(new ScratchToken("Scratch", "SCR", SUPPLY)));
    }
}

contract SelamTokenTest is ERC20Suite {
    function _deploy() internal override returns (IERC20) {
        return IERC20(address(new SelamToken(address(this))));
    }
}` }, { lang: "bash", file: "terminal", code: `forge test --gas-report` }],
        expect: "12 passing tests (6 × 2) and a gas table comparing `transfer`, `approve` and `transferFrom` for both tokens.",
      },
      {
        title: "Test permit with a real signature",
        body: ["Build the EIP-712 digest by hand once, so you never treat signatures as magic again. `makeAddrAndKey` gives you a private key that `vm.sign` can use."],
        snippets: [{ lang: "solidity", file: "test/Permit.t.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {SelamToken} from "../src/SelamToken.sol";

contract PermitTest is Test {
    bytes32 constant PERMIT_TYPEHASH =
        keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)");

    SelamToken token;
    address spender = makeAddr("spender");

    function setUp() public {
        token = new SelamToken(address(this));
    }

    function test_PermitSetsAllowance() public {
        (address owner, uint256 pk) = makeAddrAndKey("owner");
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 structHash = keccak256(abi.encode(PERMIT_TYPEHASH, owner, spender, 50e18, token.nonces(owner), deadline));
        bytes32 digest = keccak256(abi.encodePacked("\\x19\\x01", token.DOMAIN_SEPARATOR(), structHash));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);

        token.permit(owner, spender, 50e18, deadline, v, r, s);

        assertEq(token.allowance(owner, spender), 50e18);
        assertEq(token.nonces(owner), 1);
    }

    function test_RevertWhen_PermitReplayed() public {
        (address owner, uint256 pk) = makeAddrAndKey("owner");
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 structHash = keccak256(abi.encode(PERMIT_TYPEHASH, owner, spender, 1, 0, deadline));
        bytes32 digest = keccak256(abi.encodePacked("\\x19\\x01", token.DOMAIN_SEPARATOR(), structHash));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);
        token.permit(owner, spender, 1, deadline, v, r, s);
        vm.expectRevert();
        token.permit(owner, spender, 1, deadline, v, r, s);
    }
}`, highlight: [21, 22, 23] }],
      },
      {
        title: "Deploy SelamToken and add it to MetaMask",
        body: ["Write a short deploy script (same shape as Module 3) passing your dev address as owner. Then in MetaMask: **Import tokens** → paste the address. The symbol and decimals are read from the contract."],
        snippets: [{ lang: "bash", file: "terminal", code: `forge script script/DeploySelam.s.sol --rpc-url sepolia --account dev --sender $DEV --broadcast --verify
cast call $SELAM "balanceOf(address)(uint256)" $DEV --rpc-url sepolia | cast from-wei
cast send $SELAM "transfer(address,uint256)" <friend> $(cast to-wei 1000) --account dev --rpc-url sepolia` }],
        expect: "MetaMask shows 100,000,000 SLM, and the transfer appears under the token's **Transfers** tab on Etherscan.",
      },
    ],
    challenges: [
      "Add an invariant test with a handler that does random transfers, approves and transferFroms among 5 actors and asserts sum(balances) == totalSupply.",
      "Implement a fee-on-transfer variant (1% to a treasury) by overriding `_update`. Then write a vault test showing why measuring `balanceAfter - balanceBefore` matters.",
      "Implement `permit` yourself in ScratchToken using OpenZeppelin's `EIP712` and `ECDSA` helpers, and run `PermitTest` against it.",
      "Put the `--gas-report` comparison table in the README with one paragraph explaining the differences.",
    ],
  },
  exam: [
    { q: "What does a wallet actually 'hold' for an ERC-20 token?", options: ["Token files", "A private key. The balance is a row in the token contract's mapping", "A copy of the contract", "UTXOs"], answer: 1, why: "Balances live in the token contract's storage. The wallet holds keys and queries balanceOf." },
    { q: "Why does depositing USDC into a vault take two transactions without permit?", options: ["USDC is slow", "The vault must be approved first, then it pulls tokens with transferFrom", "Gas limits", "USDC needs KYC"], answer: 1, why: "transfer doesn't notify the recipient, so DeFi uses approve plus transferFrom so the contract can pull and account in one call." },
    { q: "What prevents an EIP-2612 permit signature from being replayed?", options: ["The deadline only", "A per-owner nonce plus the domain separator (chainId and token address)", "The gas price", "Nothing"], answer: 1, why: "The nonce increments on use, and the domain binds the signature to one chain and one contract." },
    { q: "`uint256 fee = amount / 10_000 * 30;` with amount = 5,000. What is fee?", options: ["15", "0", "150", "It reverts"], answer: 1, why: "5000 / 10000 truncates to 0 first. Multiply before dividing, or use mulDiv." },
    { q: "How many decimals does USDC use?", options: ["18", "8", "6", "2"], answer: 2, why: "USDC and USDT use 6 decimals. Never assume 18." },
    { q: "Why use SafeERC20.safeTransfer instead of `require(token.transfer(...))`?", options: ["It's cheaper", "Some tokens (e.g. USDT) don't return a bool, and safeTransfer handles missing and false returns", "It skips allowance checks", "It's required by the standard"], answer: 1, why: "SafeERC20 treats an empty return as success and a false return as failure, handling non-compliant tokens." },
    { q: "In OpenZeppelin v5, which single function do you override to customize mint, burn and transfer behaviour?", options: ["_beforeTokenTransfer", "_transfer", "_update", "_mint"], answer: 2, why: "v5 consolidated the hooks into `_update(from, to, value)`, which all balance changes pass through." },
    { q: "Which event signals a mint?", options: ["Mint(to, amount)", "Transfer(address(0), to, amount)", "Approval(address(0), to, amount)", "No event"], answer: 1, why: "By convention mints are Transfers from the zero address, and burns are Transfers to it." },
  ],
  interview: [
    { q: "Explain approve/transferFrom and the risks of infinite approvals.", a: "Because a token transfer doesn't notify the recipient, protocols use a pull model: the user approves a spender, and the spender calls transferFrom inside its own logic so it can account atomically. Infinite approvals save the user a transaction each time but expose their whole balance if the spender is compromised, and there are many real incidents. I default to exact approvals, support permit or Permit2 so it's one signature plus one tx, and surface revocation." },
    { q: "How do you handle tokens with different decimals?", a: "Never assume 18. Read decimals, keep amounts as integers end-to-end, and normalize explicitly when mixing tokens, for example scaling 6-decimal USDC up by 1e12 to compare with 18-decimal values. In Solidity I multiply before dividing with mulDiv and choose rounding direction in the protocol's favour. In the frontend I use parseUnits and formatUnits with bigint and never JS Number." },
    { q: "What can go wrong integrating an arbitrary ERC-20?", a: "Missing return values (USDT), fee-on-transfer so you receive less than requested, rebasing balances, pausable or blocklisted transfers, the approve-to-zero requirement, upgradeable implementations, and even hooks that allow reentrancy (ERC-777). Mitigations: SafeERC20 with forceApprove, measuring balance deltas, reentrancy guards, and an explicit allowlist of supported tokens for anything high value." },
    { q: "Why would you write tokens from scratch if OpenZeppelin exists?", a: "To learn. In production I use OpenZeppelin's audited ERC20 with extensions and override `_update` for custom rules. Writing it once by hand means I understand allowance semantics, events and edge cases, so I can review client code and spot non-standard behaviour quickly." },
  ],
  checkpoint: "Both tokens pass one shared suite, permit is tested with a real signature, SelamToken is verified on Sepolia and visible in MetaMask, and the gas comparison is in your README.",
};
