import type { Module } from "../types";

export const nfts: Module = {
  slug: "nfts-marketplace",
  phase: "products",
  title: "NFTs and a signature-based marketplace",
  tagline: "ERC-721 with an allowlist mint, IPFS metadata and royalties, then a gas-efficient marketplace where listings are free EIP-712 signatures and only purchases touch the chain.",
  hours: "8–10 hrs",
  outcomes: [
    "Implement ERC-721 and know when ERC-1155 fits better",
    "Publish content-addressed metadata on IPFS and explain why the CID matters",
    "Build a Merkle allowlist with `@openzeppelin/merkle-tree` and verify proofs on-chain",
    "Support ERC-2981 royalties and per-wallet mint limits",
    "Design off-chain signed listings (EIP-712) with nonces, deadlines and cancellation",
    "Wire list-by-signature and buy flows into your dApp",
  ],
  lessons: [
    {
      slug: "erc721-erc1155",
      title: "ERC-721 and ERC-1155",
      minutes: 16,
      summary: "Unique tokens, multi-tokens, approvals and the safe-transfer callback.",
      blocks: [
        { kind: "compare", left: "ERC-721", right: "ERC-1155", rows: [
          ["Every token unique: `ownerOf(id)`", "Each id has a fungible balance: `balanceOf(account, id)`"],
          ["One contract = one collection", "One contract = many token types (game items, editions)"],
          ["Transfer one at a time", "`safeBatchTransferFrom` moves many ids in one call"],
          ["PFPs, tickets, deeds, positions (Uniswap v3 LP)", "Editions, in-game currencies plus items, memberships"],
        ] },
        { kind: "terms", items: [
          ["approve(to, id)", "Allow one address to move one token"],
          ["setApprovalForAll(op, true)", "Allow an operator (a marketplace) to move **all** your tokens in this collection"],
          ["safeTransferFrom", "If `to` is a contract, it must implement `onERC721Received`, or the transfer reverts"],
          ["tokenURI(id)", "Returns the metadata JSON URL, usually `baseURI + id`"],
        ] },
        { kind: "callout", tone: "warn", title: "safeTransfer is an external call", text: "`_safeMint` and `safeTransferFrom` call `onERC721Received` on contract recipients, which gives them a reentrancy hook. Update all state (counters, mint limits) **before** the safe call, which is CEI again." },
        { kind: "callout", tone: "warn", title: "setApprovalForAll phishing", text: "Most NFT drains are a user signing `setApprovalForAll` for a malicious operator. In your UI, always say which contract gets approval and why, and never request it until the user actually lists." },
      ],
    },
    {
      slug: "metadata-ipfs",
      title: "Metadata, IPFS and content addressing",
      minutes: 14,
      summary: "The image isn't on-chain. Make sure what's off-chain can't be swapped.",
      blocks: [
        { kind: "code", snippet: { lang: "json", file: "metadata/1", code: `{
  "name": "Builders Pass #1",
  "description": "Proof you shipped Module 9.",
  "image": "ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi/1.png",
  "attributes": [
    { "trait_type": "Track", "value": "Full-stack" },
    { "trait_type": "Level", "display_type": "number", "value": 9 }
  ]
}` } },
        { kind: "p", text: "IPFS addresses content by its **hash (CID)**, not by location. If anyone changes a byte, the CID changes. So `ipfs://<CID>/1` is a permanent commitment, while `https://api.mycollection.com/1` can be changed by whoever runs that server. Pin your files with a pinning service (Pinata, Filebase, web3.storage) or your own IPFS node, or they may disappear." },
        { kind: "terms", items: [
          ["IPFS + pinning", "Content-addressed, needs someone to keep pinning it. The default choice"],
          ["Arweave", "Pay once, stored ~permanently"],
          ["Fully on-chain", "SVG generated in `tokenURI` as a base64 data URI. Expensive, but eternal"],
          ["Reveal", "Start with a placeholder URI, then set the final baseURI. Commit to its hash in advance for fairness"],
        ] },
        { kind: "callout", tone: "bridge", title: "Think immutable S3 keys", text: "A CID is like an S3 key that equals the SHA of the content, with a CDN (gateways) in front. You upload a folder, get one root CID, and reference files as `ipfs://<root>/<file>`. Gateways like `https://ipfs.io/ipfs/<CID>` let browsers fetch it." },
      ],
    },
    {
      slug: "allowlists-royalties",
      title: "Merkle allowlists and royalties",
      minutes: 18,
      summary: "Allowlist 10,000 addresses with one 32-byte root. Encode creator royalties on-chain.",
      blocks: [
        { kind: "p", text: "Storing 10,000 allowlisted addresses in a mapping costs ~220M gas. Instead, build a **Merkle tree** off-chain and store only the 32-byte **root**. Each minter submits a **proof** (~14 hashes for 10k leaves) that their address is a leaf. The contract recomputes up to the root in ~log₂(n) hashes." },
        { kind: "code", snippet: { lang: "typescript", file: "scripts/allowlist.ts", code: `import { StandardMerkleTree } from "@openzeppelin/merkle-tree";
import { writeFileSync } from "node:fs";

const allowlist = [
  ["0x70997970C51812dc3A010C7d01b50e0d17dc79C8"],
  ["0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"],
  ["0x90F79bf6EB2c4f870365E785982E1f101E93b906"],
];

const tree = StandardMerkleTree.of(allowlist, ["address"]);
console.log("root", tree.root);
writeFileSync("allowlist-tree.json", JSON.stringify(tree.dump()));

export function proofFor(address: string) {
  for (const [i, [a]] of tree.entries()) if (a.toLowerCase() === address.toLowerCase()) return tree.getProof(i);
  return null;
}`, highlight: [10, 15] } },
        { kind: "code", snippet: { lang: "solidity", file: "verify.sol", code: `bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(msg.sender))));
if (!MerkleProof.verify(proof, merkleRoot, leaf)) revert NotAllowlisted();` } },
        { kind: "callout", tone: "key", title: "Why the double hash?", text: "`StandardMerkleTree` hashes leaves twice so a leaf can never be confused with an internal node (a second-preimage attack). The Solidity leaf must match the TS encoding exactly: `keccak256(bytes.concat(keccak256(abi.encode(...))))`." },
        { kind: "h", text: "ERC-2981 royalties" },
        { kind: "p", text: "`royaltyInfo(tokenId, salePrice) → (receiver, amount)` tells marketplaces what to pay creators. It's a **signal, not enforcement**: marketplaces choose whether to honour it. OpenZeppelin's `ERC2981` gives you `_setDefaultRoyalty(receiver, 500)` for 5% (in basis points)." },
      ],
    },
    {
      slug: "signed-listings",
      title: "Marketplaces with off-chain listings",
      minutes: 20,
      summary: "Why OpenSea's Seaport and Blur don't store listings on-chain, and how to build the same model.",
      blocks: [
        { kind: "p", text: "Posting a listing on-chain costs the seller gas, and so does every price change and cancel. Modern marketplaces flip it: the seller **signs** an EIP-712 order (free), you store it in a normal database, and the **buyer** submits order + signature on-chain. The contract verifies the signature, moves the NFT using the seller's prior `setApprovalForAll`, and splits payment." },
        { kind: "code", snippet: { lang: "solidity", file: "Listing", code: `struct Listing {
    address seller;
    address nft;
    uint256 tokenId;
    uint256 price;
    uint256 nonce;
    uint256 deadline;
}` } },
        { kind: "list", items: [
          "**nonce**: each listing has one. On sale it's marked used, so the order can't be replayed.",
          "**cancel(nonce)**: on-chain invalidation costs gas, but it's the only way to truly kill a signature. Off-chain 'delete' just hides it.",
          "**deadline**: orders expire on their own.",
          "**Domain separator**: binds the signature to this market contract and chainId.",
          "**SignatureChecker** instead of raw ECDSA lets smart-wallet sellers (ERC-1271) list too.",
          "Before showing a listing, check off-chain that the seller still owns the token and approval is still set, or the buy will revert.",
        ] },
        { kind: "callout", tone: "bridge", title: "Orders are signed JSON in your DB", text: "This is a hybrid architecture you're perfectly placed to build: a Postgres `listings` table with the order JSON and signature, an API to create and search, an indexer marking sold or cancelled from `Sale` and `Cancelled` events, and a contract that only settles." },
      ],
    },
  ],
  lab: {
    title: "Builders Pass collection + BuildersMarket",
    intro: "Mint an allowlisted ERC-721 with IPFS metadata and 5% royalties, then build a marketplace that settles EIP-712 signed listings, paying the seller, royalty receiver and a 2% protocol fee. Full tests, then list and buy from your dApp.",
    repo: "web3-learning/09-nft-market",
    steps: [
      {
        title: "Upload art and metadata to IPFS",
        body: ["Create 3–10 images and matching metadata files named `1`, `2`, … (no extension, since `tokenURI` is `baseURI + id`). Upload the images folder, put its CID into each JSON's `image`, then upload the metadata folder. Pinata's web UI is fine."],
        expect: "Opening `https://ipfs.io/ipfs/<metadataCID>/1` shows your JSON.",
      },
      {
        title: "Generate the allowlist root",
        body: ["Include your dev address and two Anvil addresses. Save the dumped tree: your frontend serves proofs from it."],
        snippets: [{ lang: "bash", file: "terminal", code: `mkdir allowlist && cd allowlist && npm init -y && npm pkg set type=module && npm i @openzeppelin/merkle-tree
node scripts/allowlist.ts` }],
        expect: "A `root 0x…` printed and `allowlist-tree.json` written.",
      },
      {
        title: "The collection contract",
        body: ["State changes happen before `_safeMint` (CEI). `supportsInterface` must be overridden because both parents define it."],
        snippets: [{ lang: "solidity", file: "src/BuildersPass.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {MerkleProof} from "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

contract BuildersPass is ERC721, ERC2981, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000;
    uint256 public constant PRICE = 0.001 ether;
    uint256 public constant MAX_PER_WALLET = 3;

    bytes32 public immutable merkleRoot;
    uint256 public totalMinted;
    string private baseURI;
    mapping(address => uint256) public minted;

    error SoldOut();
    error WrongPrice();
    error NotAllowlisted();
    error WalletLimit();
    error WithdrawFailed();

    constructor(address owner_, string memory base, bytes32 root) ERC721("Builders Pass", "BLDR") Ownable(owner_) {
        baseURI = base;
        merkleRoot = root;
        _setDefaultRoyalty(owner_, 500);
    }

    function allowlistMint(uint256 quantity, bytes32[] calldata proof) external payable {
        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(msg.sender))));
        if (!MerkleProof.verify(proof, merkleRoot, leaf)) revert NotAllowlisted();
        if (msg.value != PRICE * quantity) revert WrongPrice();
        if (totalMinted + quantity > MAX_SUPPLY) revert SoldOut();
        if (minted[msg.sender] + quantity > MAX_PER_WALLET) revert WalletLimit();
        minted[msg.sender] += quantity;
        uint256 next = totalMinted;
        totalMinted = next + quantity;
        for (uint256 i = 1; i <= quantity; i++) _safeMint(msg.sender, next + i);
    }

    function withdraw() external onlyOwner {
        (bool ok, ) = owner().call{value: address(this).balance}("");
        if (!ok) revert WithdrawFailed();
    }

    function _baseURI() internal view override returns (string memory) {
        return baseURI;
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC2981) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}`, highlight: [33, 34, 38, 39, 40, 41] }],
      },
      {
        title: "Test the mint",
        body: ["Build a 2-leaf tree **in Solidity** for tests. With two leaves, each leaf's proof is just the other leaf. Cover the happy path plus every revert."],
        snippets: [{ lang: "solidity", file: "test/BuildersPass.t.sol", code: `    function _leaf(address a) internal pure returns (bytes32) {
        return keccak256(bytes.concat(keccak256(abi.encode(a))));
    }

    function setUp() public {
        bytes32 a = _leaf(alice);
        bytes32 b = _leaf(bob);
        bytes32 root = a < b ? keccak256(abi.encode(a, b)) : keccak256(abi.encode(b, a));
        pass = new BuildersPass(address(this), "ipfs://CID/", root);
        vm.deal(alice, 1 ether);
        vm.deal(carol, 1 ether);
    }

    function test_AllowlistedCanMint() public {
        bytes32[] memory proof = new bytes32[](1);
        proof[0] = _leaf(bob);
        vm.prank(alice);
        pass.allowlistMint{value: 0.002 ether}(2, proof);
        assertEq(pass.balanceOf(alice), 2);
        assertEq(pass.tokenURI(2), "ipfs://CID/2");
    }

    function test_RevertWhen_NotAllowlisted() public {
        bytes32[] memory proof = new bytes32[](1);
        proof[0] = _leaf(bob);
        vm.prank(carol);
        vm.expectRevert(BuildersPass.NotAllowlisted.selector);
        pass.allowlistMint{value: 0.001 ether}(1, proof);
    }

    function test_RoyaltyIsFivePercent() public view {
        (address receiver, uint256 amount) = pass.royaltyInfo(1, 1 ether);
        assertEq(receiver, address(this));
        assertEq(amount, 0.05 ether);
    }` }],
        expect: "Add WrongPrice and WalletLimit tests yourself. All green.",
      },
      {
        title: "The marketplace contract",
        body: ["Settlement order: checks, then mark the nonce used, then transfer the NFT, then pay out. `try/catch` on `royaltyInfo` tolerates collections without ERC-2981."],
        snippets: [{ lang: "solidity", file: "src/BuildersMarket.sol", code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC2981} from "@openzeppelin/contracts/interfaces/IERC2981.sol";

contract BuildersMarket is EIP712, ReentrancyGuard {
    struct Listing {
        address seller;
        address nft;
        uint256 tokenId;
        uint256 price;
        uint256 nonce;
        uint256 deadline;
    }

    bytes32 public constant LISTING_TYPEHASH =
        keccak256("Listing(address seller,address nft,uint256 tokenId,uint256 price,uint256 nonce,uint256 deadline)");
    uint256 public constant FEE_BPS = 200;
    address public immutable treasury;
    mapping(address => mapping(uint256 => bool)) public nonceUsed;

    event Sale(address indexed nft, uint256 indexed tokenId, address seller, address indexed buyer, uint256 price);
    event Cancelled(address indexed seller, uint256 nonce);

    error Expired();
    error WrongPrice();
    error NonceUsed();
    error BadSignature();
    error PayFailed();

    constructor(address treasury_) EIP712("BuildersMarket", "1") {
        treasury = treasury_;
    }

    function hashListing(Listing calldata l) public view returns (bytes32) {
        return _hashTypedDataV4(
            keccak256(abi.encode(LISTING_TYPEHASH, l.seller, l.nft, l.tokenId, l.price, l.nonce, l.deadline))
        );
    }

    function buy(Listing calldata l, bytes calldata signature) external payable nonReentrant {
        if (block.timestamp > l.deadline) revert Expired();
        if (msg.value != l.price) revert WrongPrice();
        if (nonceUsed[l.seller][l.nonce]) revert NonceUsed();
        if (!SignatureChecker.isValidSignatureNow(l.seller, hashListing(l), signature)) revert BadSignature();

        nonceUsed[l.seller][l.nonce] = true;
        IERC721(l.nft).safeTransferFrom(l.seller, msg.sender, l.tokenId);

        (address royaltyTo, uint256 royalty) = _royalty(l.nft, l.tokenId, l.price);
        uint256 fee = (l.price * FEE_BPS) / 10_000;
        _pay(treasury, fee);
        if (royalty > 0) _pay(royaltyTo, royalty);
        _pay(l.seller, l.price - fee - royalty);

        emit Sale(l.nft, l.tokenId, l.seller, msg.sender, l.price);
    }

    function cancel(uint256 nonce) external {
        nonceUsed[msg.sender][nonce] = true;
        emit Cancelled(msg.sender, nonce);
    }

    function _royalty(address nft, uint256 id, uint256 price) internal view returns (address, uint256) {
        try IERC2981(nft).royaltyInfo(id, price) returns (address to, uint256 amount) {
            return amount > price / 10 ? (to, price / 10) : (to, amount);
        } catch {
            return (address(0), 0);
        }
    }

    function _pay(address to, uint256 amount) internal {
        (bool ok, ) = to.call{value: amount}("");
        if (!ok) revert PayFailed();
    }
}`, highlight: [47, 48, 49, 50, 52, 53] }],
      },
      {
        title: "Test settlement with a real signature",
        body: ["Mint to a seller created with `makeAddrAndKey`, approve the market, sign the digest from `hashListing`, buy as another user, and assert ownership and all three payouts. Then test replay, expiry and cancel."],
        snippets: [{ lang: "solidity", file: "test/BuildersMarket.t.sol", code: `    function _sign(BuildersMarket.Listing memory l) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(sellerKey, market.hashListing(l));
        return abi.encodePacked(r, s, v);
    }

    function test_BuyPaysEveryone() public {
        BuildersMarket.Listing memory l = BuildersMarket.Listing(seller, address(pass), 1, 1 ether, 0, block.timestamp + 1 days);
        bytes memory sig = _sign(l);
        uint256 sellerBefore = seller.balance;

        vm.prank(buyer);
        market.buy{value: 1 ether}(l, sig);

        assertEq(pass.ownerOf(1), buyer);
        assertEq(treasury.balance, 0.02 ether);
        assertEq(seller.balance - sellerBefore, 0.93 ether);
    }

    function test_RevertWhen_Replayed() public {
        BuildersMarket.Listing memory l = BuildersMarket.Listing(seller, address(pass), 1, 1 ether, 0, block.timestamp + 1 days);
        bytes memory sig = _sign(l);
        vm.prank(buyer);
        market.buy{value: 1 ether}(l, sig);
        vm.deal(buyer, 1 ether);
        vm.prank(buyer);
        vm.expectRevert(BuildersMarket.NonceUsed.selector);
        market.buy{value: 1 ether}(l, sig);
    }`, highlight: [2, 3, 16] }],
        expect: "Seller receives 0.93 ETH (price − 2% fee − 5% royalty). In this setup the royalty receiver is the pass owner, so check that too.",
      },
      {
        title: "List by signature from the dApp",
        body: ["Approval happens once per collection, then each listing is a free signature stored in your backend (a Next.js route handler writing to Postgres)."],
        snippets: [{ lang: "typescript", file: "src/lib/list.ts", code: `const types = {
  Listing: [
    { name: "seller", type: "address" },
    { name: "nft", type: "address" },
    { name: "tokenId", type: "uint256" },
    { name: "price", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
} as const;

export async function createListing(wallet: WalletClient, seller: Address, tokenId: bigint, priceEth: string) {
  const listing = {
    seller,
    nft: PASS,
    tokenId,
    price: parseEther(priceEth),
    nonce: BigInt(Date.now()),
    deadline: BigInt(Math.floor(Date.now() / 1000) + 7 * 86400),
  };
  const signature = await wallet.signTypedData({
    account: seller,
    domain: { name: "BuildersMarket", version: "1", chainId: sepolia.id, verifyingContract: MARKET },
    types,
    primaryType: "Listing",
    message: listing,
  });
  await fetch("/api/listings", { method: "POST", body: JSON.stringify({ listing, signature }, (_, v) => (typeof v === "bigint" ? v.toString() : v)) });
}` }],
      },
      {
        title: "Buy from the dApp",
        body: ["Load listings from your API, convert string fields back to bigint, simulate `buy` with `value: listing.price`, then write and wait. On success, mark the listing sold, or better, let your Ponder indexer do it from the `Sale` event."],
        expect: "A second wallet buys the NFT, it shows up in that wallet's MetaMask NFT tab, and the listing disappears.",
      },
    ],
    challenges: [
      "Index `Transfer`, `Sale` and `Cancelled` with Ponder. Hide listings whose seller no longer owns the token or has revoked approval.",
      "Add collection offers: a buyer signs 'any token from collection X for Y WETH', and any holder can accept it.",
      "Rewrite the collection as ERC-1155 editions with `mintBatch` and compare gas for minting 10 items.",
      "Make the art fully on-chain: generate an SVG in `tokenURI` that encodes the holder's progress level.",
    ],
  },
  exam: [
    { q: "When is ERC-1155 a better fit than ERC-721?", options: ["Unique 1/1 art", "Many fungible copies of several item types, with batch transfers", "Never", "Only for governance"], answer: 1, why: "ERC-1155 handles multiple token ids with balances in one contract and supports batch operations." },
    { q: "Why is `ipfs://<CID>/1` stronger than `https://api.example.com/1` for metadata?", options: ["It's faster", "The CID is a hash of the content, so the content can't change silently", "HTTPS is insecure", "Marketplaces require it"], answer: 1, why: "Content addressing makes the reference a commitment. A web server can change what it returns at any time." },
    { q: "How much on-chain storage does a Merkle allowlist of 10,000 addresses need?", options: ["10,000 slots", "One 32-byte root", "100 slots", "None, it's all off-chain"], answer: 1, why: "Only the root is stored. Each user provides a proof of about log₂(n) hashes." },
    { q: "Why does the leaf use a double keccak256 with OpenZeppelin's StandardMerkleTree?", options: ["Extra randomness", "To prevent second-preimage attacks where an internal node is passed as a leaf", "To save gas", "Required by ERC-721"], answer: 1, why: "Hashing leaves twice makes them distinguishable from 64-byte internal node preimages." },
    { q: "Is ERC-2981 royalty payment enforced by the standard?", options: ["Yes, transfers revert without payment", "No, it's information marketplaces may honour", "Only on L2s", "Only for ERC-1155"], answer: 1, why: "royaltyInfo only reports the amount and receiver. Enforcement depends on the marketplace contract." },
    { q: "In a signed-listing marketplace, who pays gas to list?", options: ["The seller, per listing", "Nobody: listing is an off-chain signature, and the buyer pays gas on purchase", "The marketplace", "The royalty receiver"], answer: 1, why: "Sellers sign EIP-712 orders for free. Only settlement (and on-chain cancels) cost gas." },
    { q: "How do you truly invalidate a signed listing?", options: ["Delete it from the database", "Mark its nonce used on-chain via cancel()", "Wait for the gas price to rise", "Transfer the NFT back to yourself"], answer: 1, why: "A copied signature remains valid until the contract considers its nonce used or it expires." },
    { q: "Why use SignatureChecker instead of ECDSA.recover for listings?", options: ["Cheaper", "It also validates ERC-1271 signatures from smart-contract wallets", "ECDSA is broken", "It handles royalties"], answer: 1, why: "Smart wallets sign via isValidSignature. SignatureChecker tries ECDSA and falls back to ERC-1271." },
  ],
  interview: [
    { q: "How would you build an NFT marketplace?", a: "Off-chain orders with on-chain settlement, like Seaport. Sellers approve the market once per collection and sign EIP-712 listings that include nonce, deadline, price and the domain bound to chain and contract. Listings live in Postgres behind an API. The buyer calls buy with order and signature. The contract checks deadline, price, nonce and signature via SignatureChecker for smart wallets, marks the nonce, transfers the NFT, and pays fee, ERC-2981 royalty (capped) and seller. An indexer consumes Sale, Cancelled and Transfer events to keep listings valid." },
    { q: "How do Merkle allowlists work?", a: "Build a Merkle tree of allowlisted addresses off-chain and store just the root on-chain. A minter submits a proof (sibling hashes along the path). The contract hashes up from their leaf and compares to the root, in O(log n). With OpenZeppelin's StandardMerkleTree the leaf is double-hashed abi.encode of the values, and the Solidity side must match exactly. Updating the list means updating the root." },
    { q: "Where should NFT metadata live?", a: "Content-addressed storage: IPFS with reliable pinning, or Arweave, referenced by CID so it can't be swapped. Fully on-chain SVG when permanence matters more than cost. If a reveal is needed, use a placeholder then a one-time baseURI update, ideally committing to the final CID's hash in advance. Avoid mutable HTTPS endpoints unless the project explicitly wants dynamic metadata, and then say so." },
    { q: "What security issues are specific to NFTs?", a: "Reentrancy through onERC721Received on safeMint and safeTransfer, so update counters first. setApprovalForAll phishing. Signature replay in lazy mints and listings, so use nonces, deadlines and domain binding. Weak randomness for traits using block values. Unbounded loops in batch mints. And royalty or fee math that can underflow if royalty plus fee exceeds price, so cap it." },
  ],
  checkpoint: "Builders Pass is minted via allowlist with IPFS metadata, BuildersMarket settles signed listings with fee and royalty split, everything is tested, and a second wallet can buy from your dApp.",
};
