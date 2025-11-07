// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./ICampusIdentity.sol";
import "./ProblemManager.sol";

contract ResolutionManager is Ownable {
    ICampusIdentity public identity;
    ProblemManager public problemManager;

    event ResolutionSubmitted(uint256 indexed id, address indexed authority, string proof);

    constructor(address _identity, address _problemManager) Ownable(msg.sender) { // FIXED: Added Ownable(msg.sender)
        identity = ICampusIdentity(_identity);
        problemManager = ProblemManager(_problemManager);
    }

    function setProblemManager(address _pm) external onlyOwner {
        problemManager = ProblemManager(_pm);
    }

    /// Authorities call this function to submit a proof (IPFS CID). This contract then calls ProblemManager.markResolved.
    function submitResolution(uint256 id, string calldata proofIpfsHash) external {
        require(identity.isAuthority(msg.sender), "ResolutionManager: only authority");
        // problemManager.markResolved requires that this contract (resolution manager) be set on ProblemManager
        problemManager.markResolved(id, proofIpfsHash, msg.sender);
        emit ResolutionSubmitted(id, msg.sender, proofIpfsHash);
    }
}
