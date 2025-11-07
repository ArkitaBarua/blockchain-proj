// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./ICampusToken.sol";

contract RewardDistributor is Ownable {
    ICampusToken public token;
    address public problemManager; // only this address may call reward hooks

    // token amounts (in token smallest unit). Modify via admin calls.
    uint256 public reportReward;
    uint256 public voteReward;
    uint256 public resolutionReward;

    // bookkeeping to prevent repeated rewards
    mapping(uint256 => bool) public reportPaid;
    mapping(uint256 => mapping(address => bool)) public votePaid; // problemId -> voter -> rewarded
    mapping(uint256 => bool) public resolutionPaid;

    event ReportRewarded(address indexed reporter, uint256 indexed problemId, uint256 amount);
    event VoteRewarded(address indexed voter, uint256 indexed problemId, uint256 amount);
    event ResolutionRewarded(address indexed resolver, uint256 indexed problemId, uint256 amount);

    modifier onlyProblemManager() {
        require(msg.sender == problemManager, "RewardDistributor: only problem manager");
        _;
    }

    constructor(address _token) Ownable(msg.sender) { // FIXED: Added Ownable(msg.sender)
        token = ICampusToken(_token);
        // sensible defaults (can be changed by owner)
        reportReward = 1 * 10**18; // 1 token (if token uses 18 decimals)
        voteReward = 1 * 10**17;   // 0.1 token
        resolutionReward = 5 * 10**18; // 5 tokens
    }

    function setProblemManager(address _pm) external onlyOwner {
        problemManager = _pm;
    }

    function setToken(address _token) external onlyOwner {
        token = ICampusToken(_token);
    }

    function setRewards(uint256 _report, uint256 _vote, uint256 _resolution) external onlyOwner {
        reportReward = _report;
        voteReward = _vote;
        resolutionReward = _resolution;
    }

    /// Hooks - called by ProblemManager when actions happen
    function onReport(address reporter, uint256 problemId) external onlyProblemManager {
        if (!reportPaid[problemId]) {
            reportPaid[problemId] = true;
            token.mint(reporter, reportReward);
            emit ReportRewarded(reporter, problemId, reportReward);
        }
    }

    function onVote(address voter, uint256 problemId, int8 /*vote*/) external onlyProblemManager {
        // reward a user once per problem for participating in voting
        if (!votePaid[problemId][voter]) {
            votePaid[problemId][voter] = true;
            token.mint(voter, voteReward);
            emit VoteRewarded(voter, problemId, voteReward);
        }
    }

    function onResolve(address resolver, uint256 problemId) external onlyProblemManager {
        if (!resolutionPaid[problemId]) {
            resolutionPaid[problemId] = true;
            token.mint(resolver, resolutionReward);
            emit ResolutionRewarded(resolver, problemId, resolutionReward);
        }
    }
}
