// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./ICampusIdentity.sol";
import "./IRewardDistributor.sol";

contract ProblemManager is Ownable {
    ICampusIdentity public identity;
    IRewardDistributor public rewards;
    address public resolutionManager; // address allowed to mark problems resolved (ResolutionManager contract)

    uint256 public nextProblemId;

    enum Status { Open, Resolved }

    struct Problem {
        uint256 id;
        address reporter;
        string ipfsHash;      // IPFS CID that contains description + images (recommended)
        string category;
        uint256 upvotes;
        uint256 downvotes;
        Status status;
        string resolutionProof; // IPFS CID submitted when resolved
        address resolver;
        uint256 createdAt;
        uint256 resolvedAt;
    }

    mapping(uint256 => Problem) public problems;
    mapping(uint256 => mapping(address => int8)) public votes; // 1 = up, -1 = down, 0 = none

    event ProblemReported(uint256 indexed id, address indexed reporter, string ipfsHash, string category);
    event Voted(uint256 indexed id, address indexed voter, int8 vote);
    event ProblemResolved(uint256 indexed id, address indexed resolver, string proof);

    constructor(address _identity) Ownable(msg.sender) { // FIXED: Added Ownable(msg.sender)
        identity = ICampusIdentity(_identity);
    }

    function setRewardDistributor(address _rewards) external onlyOwner {
        rewards = IRewardDistributor(_rewards);
    }

    function setResolutionManager(address _mgr) external onlyOwner {
        resolutionManager = _mgr;
    }

    /// Report a new problem - store only the IPFS CID (not images) to save gas.
    function reportProblem(string calldata ipfsHash, string calldata category) external {
        require(identity.isRegistered(msg.sender), "ProblemManager: caller not registered");
        uint256 id = nextProblemId++;
        problems[id] = Problem(id, msg.sender, ipfsHash, category, 0, 0, Status.Open, "", address(0), block.timestamp, 0);
        emit ProblemReported(id, msg.sender, ipfsHash, category);
        if (address(rewards) != address(0)) {
            rewards.onReport(msg.sender, id);
        }
    }

    /// Vote: upvote (1) or downvote (-1). Users may change their vote; reward is only given once per user per problem.
    function vote(uint256 id, int8 _vote) external {
        require(identity.isRegistered(msg.sender), "ProblemManager: caller not registered");
        require(_vote == 1 || _vote == -1, "ProblemManager: invalid vote");
        require(problems[id].reporter != address(0), "ProblemManager: no such problem");

        int8 previous = votes[id][msg.sender];
        require(previous != _vote, "ProblemManager: already cast same vote");

        if (previous == 1) {
            problems[id].upvotes -= 1;
        } else if (previous == -1) {
            problems[id].downvotes -= 1;
        }

        if (_vote == 1) {
            problems[id].upvotes += 1;
        } else {
            problems[id].downvotes += 1;
        }

        votes[id][msg.sender] = _vote;
        emit Voted(id, msg.sender, _vote);

        if (address(rewards) != address(0)) {
            rewards.onVote(msg.sender, id, _vote);
        }
    }

    /// Called by the ResolutionManager contract (set by owner) to mark a problem resolved.
    function markResolved(uint256 id, string calldata proofIpfsHash, address resolver) external {
        require(msg.sender == resolutionManager, "ProblemManager: only resolution manager");
        Problem storage p = problems[id];
        require(p.reporter != address(0), "ProblemManager: no such problem");
        require(p.status == Status.Open, "ProblemManager: already resolved");

        p.status = Status.Resolved;
        p.resolutionProof = proofIpfsHash;
        p.resolver = resolver;
        p.resolvedAt = block.timestamp;

        emit ProblemResolved(id, resolver, proofIpfsHash);

        if (address(rewards) != address(0)) {
            rewards.onResolve(resolver, id);
        }
    }

    /* ---- View helpers ---- */
    function getProblem(uint256 id) external view returns (Problem memory) {
        return problems[id];
    }

    function getReporter(uint256 id) external view returns (address) {
        return problems[id].reporter;
    }
}
