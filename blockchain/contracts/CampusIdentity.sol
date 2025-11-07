// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "./ICampusIdentity.sol";

contract CampusIdentity is AccessControl, ICampusIdentity {
    bytes32 public constant AUTHORITY_ROLE = keccak256("AUTHORITY_ROLE");
    bytes32 public constant STUDENT_ROLE = keccak256("STUDENT_ROLE");

    struct Profile {
        string name;
        string institution;
        bool verified; // true for authorities, false for regular students
    }

    mapping(address => Profile) private _profiles;
    mapping(address => bool) private _registered;

    event UserRegistered(address indexed user, string name, string institution);
    event AuthorityAdded(address indexed authority);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender); // FIXED: Changed from _setupRole
    }

    /// @notice Register as a student (anyone can call). Basic info kept on-chain.
    function registerStudent(string calldata name, string calldata institution) external {
        require(!_registered[msg.sender], "CampusIdentity: already registered");
        _profiles[msg.sender] = Profile(name, institution, false);
        _registered[msg.sender] = true;
        _grantRole(STUDENT_ROLE, msg.sender);
        emit UserRegistered(msg.sender, name, institution);
    }

    /// @notice Admin-only: add a verified authority (e.g. staff/warden/maintenance head).
    function addAuthority(address authority, string calldata name, string calldata institution) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(!_registered[authority], "CampusIdentity: already registered");
        _profiles[authority] = Profile(name, institution, true);
        _registered[authority] = true;
        _grantRole(AUTHORITY_ROLE, authority);
        emit UserRegistered(authority, name, institution);
        emit AuthorityAdded(authority);
    }

    /* ---- Read helpers ---- */
    function isAuthority(address account) external view override returns (bool) {
        return hasRole(AUTHORITY_ROLE, account);
    }

    function isStudent(address account) external view override returns (bool) {
        return hasRole(STUDENT_ROLE, account);
    }

    function isRegistered(address account) external view override returns (bool) {
        return _registered[account];
    }

    function getProfile(address account) external view returns (string memory name, string memory institution, bool verified) {
        Profile storage p = _profiles[account];
        return (p.name, p.institution, p.verified);
    }
}
