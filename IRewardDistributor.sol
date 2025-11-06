pragma solidity ^0.8.19;


interface IRewardDistributor {
function onReport(address reporter, uint256 problemId) external;
function onVote(address voter, uint256 problemId, int8 vote) external;
function onResolve(address resolver, uint256 problemId) external;
}