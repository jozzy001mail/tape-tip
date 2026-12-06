// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @title TapeTipJar — payment links with a TapeOut policy gate
/// @notice Creators make payment links (min tip, max tip, daily budget).
///  Every tip is first evaluated by a live TapeOut NAND circuit (Cerebr public
///  AND processor on X Layer mainnet, circuit #1): bit0 = amount in range,
///  bit1 = tipper consent. The client runs eval() pre-flight and records the
///  circuit's 1-byte verdict in the TipSent event for audit. On-chain, this
///  contract enforces the same amount range + daily budget in wei.
///  When this contract is deployed on X Layer mainnet (same chain as the
///  TapeOut processor), the gate can be re-evaluated on-chain in tip().
/// @dev X Layer testnet deployment target: chain 1952. Gas token: testnet OKB.
contract TapeTipJar {
    struct Link {
        address payable creator;
        uint256 minTip;
        uint256 maxTip;
        uint256 dailyBudget;
        string name;
        bool exists;
    }

    uint256 public nextLinkId;
    mapping(uint256 => Link) public links;
    /// linkId => unix day (block.timestamp / 1 days) => wei tipped that day
    mapping(uint256 => mapping(uint256 => uint256)) public spentPerDay;

    event LinkCreated(
        uint256 indexed linkId,
        address indexed creator,
        uint256 minTip,
        uint256 maxTip,
        uint256 dailyBudget,
        string name
    );
    event TipSent(
        uint256 indexed linkId,
        address indexed from,
        address indexed creator,
        uint256 amount,
        bytes1 tapeOutVerdict,
        uint256 day
    );

    error BadRange();
    error NoBudget();
    error LinkMissing();
    error TipOutOfRange();
    error TransferFailed();

    function createLink(
        uint256 minTip,
        uint256 maxTip,
        uint256 dailyBudget,
        string calldata name
    ) external returns (uint256 linkId) {
        if (minTip == 0 || maxTip < minTip || dailyBudget < maxTip) revert BadRange();
        linkId = nextLinkId++;
        links[linkId] = Link(payable(msg.sender), minTip, maxTip, dailyBudget, name, true);
        emit LinkCreated(linkId, msg.sender, minTip, maxTip, dailyBudget, name);
    }

    /// @param tapeOutVerdict the 1-byte output of TapeOut eval(circuit #1, inputs)
    ///  on the Cerebr processor (0x01 = gate passed). Recorded, not trusted:
    ///  amount + budget are enforced on-chain below regardless.
    function tip(uint256 linkId, bytes1 tapeOutVerdict) external payable {
        Link storage link = links[linkId];
        if (!link.exists) revert LinkMissing();
        if (msg.value < link.minTip || msg.value > link.maxTip) revert TipOutOfRange();
        uint256 day = block.timestamp / 1 days;
        if (spentPerDay[linkId][day] + msg.value > link.dailyBudget) revert NoBudget();
        spentPerDay[linkId][day] += msg.value;
        (bool ok, ) = link.creator.call{value: msg.value}("");
        if (!ok) revert TransferFailed();
        emit TipSent(linkId, msg.sender, link.creator, msg.value, tapeOutVerdict, day);
    }
}
