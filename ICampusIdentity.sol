pragma solidity ^0.8.19;


interface ICampusIdentity {
function isAuthority(address account) external view returns (bool);
function isStudent(address account) external view returns (bool);
function isRegistered(address account) external view returns (bool);
}