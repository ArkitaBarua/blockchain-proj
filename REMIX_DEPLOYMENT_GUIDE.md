# Remix IDE Deployment Guide

This guide will walk you through deploying your campus management smart contracts via Remix IDE.

## 📋 Prerequisites

1. MetaMask or another Web3 wallet installed
2. Test ETH on your chosen network (Sepolia, Mumbai Polygon, etc.)
3. Access to Remix IDE: https://remix.ethereum.org/

## 🔗 Smart Contract System Overview

Your system consists of 5 contracts with dependencies:

```
ICampusIdentity → ICampusToken → IRewardDistributor (interfaces)
     ↓                ↓                  ↓
CampusIdentity → CampusToken → RewardDistributor
                                       ↓
                                ProblemManager
                                       ↑
                              ResolutionManager
```

**Deployment Order:**
1. ICampusIdentity.sol (interface)
2. ICampusToken.sol (interface)
3. IRewardDistributor.sol (interface)
4. CampusIdentity.sol
5. CampusToken.sol
6. RewardDistributor.sol
7. ProblemManager.sol
8. ResolutionManager.sol

**Contract Dependencies:**
- `CampusIdentity` - No dependencies
- `CampusToken` - No dependencies (but interfaces need to be imported)
- `RewardDistributor` - Depends on: ICampusToken, CampusToken
- `ProblemManager` - Depends on: ICampusIdentity, CampusIdentity, IRewardDistributor
- `ResolutionManager` - Depends on: ICampusIdentity, CampusIdentity, ProblemManager

## 🚀 Step-by-Step Deployment

### Step 1: Import OpenZeppelin Contracts to Remix

Remix needs access to OpenZeppelin contracts. The easiest way is to use Remix's built-in GitHub import feature:

**Method 1: Direct GitHub Imports (EASIEST)**

Remix can automatically fetch contracts from GitHub when you use `import` statements. Your contracts already use the correct import format:
- `import "@openzeppelin/contracts/access/AccessControl.sol";`
- `import "@openzeppelin/contracts/token/ERC20/ERC20.sol";`
- `import "@openzeppelin/contracts/access/Ownable.sol";`

When Remix compiles, it will automatically fetch these from the OpenZeppelin GitHub repository.

**Method 2: Manual Import (If GitHub import fails)**

1. Go to: https://github.com/OpenZeppelin/openzeppelin-contracts
2. Click on "Code" → "Download ZIP"
3. Extract the ZIP file
4. In Remix, go to your workspace and create folder: `@openzeppelin/contracts/`
5. Copy the following folders from the downloaded OpenZeppelin contracts:
   - `contracts/access/` (folder)
   - `contracts/token/` (folder)
   - `contracts/utils/` (folder if needed for dependencies)
   - `contracts/interfaces/` (folder if needed)

**You need these OpenZeppelin contracts:**
- `access/AccessControl.sol`
- `access/Ownable.sol`
- `token/ERC20/ERC20.sol`
- Any additional dependency files (check errors during compilation)

### Step 2: Create Your Contract Files in Remix

Create the following files in Remix's file explorer:

1. `contracts/interfaces/ICampusIdentity.sol`
2. `contracts/interfaces/ICampusToken.sol`
3. `contracts/interfaces/IRewardDistributor.sol`
4. `contracts/CampusIdentity.sol`
5. `contracts/CampusToken.sol`
6. `contracts/RewardDistributor.sol`
7. `contracts/ProblemManager.sol`
8. `contracts/ResolutionManager.sol`

**Important:** Copy the exact code from your files. Make sure the import paths match your OpenZeppelin setup.

### Step 3: Compile Contracts

1. Go to the **Solidity Compiler** tab in Remix
2. Select compiler version: **0.8.19** or higher
3. Click **Compile ICampusIdentity.sol** first (just to check)
4. Then compile **CampusIdentity.sol**, **CampusToken.sol**, etc.
5. Fix any import path errors if they occur

### Step 4: Deploy Contracts in Order

Go to the **Deploy & Run Transactions** tab:

#### 4.1 Deploy CampusIdentity
- **Contract:** CampusIdentity
- **No constructor parameters needed**
- Click **Deploy**
- **SAVE THE CONTRACT ADDRESS** (e.g., `0x...Identity`)

#### 4.2 Deploy CampusToken
- **Contract:** CampusToken
- **Constructor parameters:**
  - `name_`: "Campus Token"
  - `symbol_`: "CAMP"
- Click **Deploy**
- **SAVE THE CONTRACT ADDRESS** (e.g., `0x...Token`)

#### 4.3 Deploy RewardDistributor
- **Contract:** RewardDistributor
- **Constructor parameter:**
  - `_token`: `<CampusToken address from step 4.2>`
- Click **Deploy**
- **SAVE THE CONTRACT ADDRESS** (e.g., `0x...Rewards`)

#### 4.4 Deploy ProblemManager
- **Contract:** ProblemManager
- **Constructor parameter:**
  - `_identity`: `<CampusIdentity address from step 4.1>`
- Click **Deploy**
- **SAVE THE CONTRACT ADDRESS** (e.g., `0x...Problem`)

#### 4.5 Deploy ResolutionManager
- **Contract:** ResolutionManager
- **Constructor parameters:**
  - `_identity`: `<CampusIdentity address from step 4.1>`
  - `_problemManager`: `<ProblemManager address from step 4.4>`
- Click **Deploy**
- **SAVE THE CONTRACT ADDRESS** (e.g., `0x...Resolution`)

### Step 5: Configure Contract Permissions

After deployment, you need to connect the contracts:

#### 5.1 Grant MINTER_ROLE to RewardDistributor
1. In **CampusToken** contract, find `grantRole` function
2. First, call `MINTER_ROLE()` getter to get the role value
3. **Parameters:**
   - `role`: `<Copy the value from MINTER_ROLE()` 
   - `account`: `<RewardDistributor address>`
4. Click **Transact**

**Alternative:** You can also use OpenZeppelin's `AccessControl.grantRole()` directly with the keccak256 hash of "MINTER_ROLE"

#### 5.2 Set ProblemManager as resolution manager
1. In **ProblemManager** contract, find `setResolutionManager` function
2. **Parameters:**
   - `_mgr`: `<ResolutionManager address>`
3. Click **Transact**

#### 5.3 Set RewardDistributor in ProblemManager
1. In **ProblemManager** contract, find `setRewardDistributor` function
2. **Parameters:**
   - `_rewards`: `<RewardDistributor address>`
3. Click **Transact**

#### 5.4 Set ProblemManager in RewardDistributor
1. In **RewardDistributor** contract, find `setProblemManager` function
2. **Parameters:**
   - `_pm`: `<ProblemManager address>`
3. Click **Transact**

### Step 6: (Optional) Add Test Authority

To test authority functions:

1. In **CampusIdentity** contract, find `addAuthority` function
2. **Parameters:**
   - `authority`: `<an address you control>`
   - `name`: "Test Authority"
   - `institution`: "Your Institution"
3. Click **Transact**

## ✅ Verification Checklist

After deployment, verify:

- [ ] CampusIdentity deployed and contract saved
- [ ] CampusToken deployed with correct name/symbol
- [ ] RewardDistributor deployed with token reference
- [ ] ProblemManager deployed with identity reference
- [ ] ResolutionManager deployed with identity and problem manager
- [ ] MINTER_ROLE granted to RewardDistributor
- [ ] ResolutionManager set in ProblemManager
- [ ] RewardDistributor set in ProblemManager
- [ ] ProblemManager set in RewardDistributor
- [ ] Test authority added (optional)

## 📝 Contract Addresses Template

Save your addresses:

```
CampusIdentity:     ______________________________
CampusToken:        ______________________________
RewardDistributor:  ______________________________
ProblemManager:     ______________________________
ResolutionManager:  ______________________________
```

## 🔧 Common Issues & Solutions

### Issue: OpenZeppelin imports not found
**Solution:** Copy OpenZeppelin contracts to Remix file system with correct folder structure

### Issue: "Already registered" error
**Solution:** You're trying to register the same address twice. Use a different address or call registerStudent only once per address.

### Issue: "Only problem manager" error
**Solution:** You forgot to call `setProblemManager` on RewardDistributor

### Issue: "Only resolution manager" error
**Solution:** You forgot to call `setResolutionManager` on ProblemManager

### Issue: "Not authorized" or role errors
**Solution:** Make sure you granted MINTER_ROLE to RewardDistributor

## 🧪 Quick Test Flow

1. **Register a student:**
   - Call `registerStudent("Alice", "University X")` on CampusIdentity
   
2. **Report a problem:**
   - Call `reportProblem("QmHash123...", "Infrastructure")` on ProblemManager
   - Should receive 1 token in CampusToken
   
3. **Vote on a problem:**
   - Call `vote(0, 1)` on ProblemManager
   - Should receive 0.1 tokens
   
4. **Resolve a problem (as authority):**
   - Call `submitResolution(0, "QmProof123...")` on ResolutionManager
   - Should receive 5 tokens

## 📚 Next Steps

1. Update your frontend's `contracts.json` with the deployed addresses
2. Test the full integration with your React app
3. Monitor gas costs and optimize if needed
4. Consider upgrading to a mainnet-compatible network when ready

## 🌐 Network Recommendations

**For Testing:**
- Sepolia (Ethereum testnet) - Most stable
- Mumbai (Polygon testnet) - Lower gas fees

**For Mainnet:**
- Polygon (low fees recommended for this use case)
- BNB Chain
- Base

## 💡 Gas Optimization Tips

- CampusIdentity operations are cheap (mostly storage)
- CampusToken uses standard ERC20 (moderate gas)
- ProblemManager stores IPFS hashes (cheap string storage)
- Consider batching operations if deploying to mainnet

---

**Need Help?** Check your Remix console for detailed error messages. Most issues are import-path or missing configuration related.

## 📊 Quick Reference: Contract Configuration Summary

| Contract | Deploys with | Then Configure |
|----------|-------------|----------------|
| **CampusIdentity** | No parameters | None |
| **CampusToken** | name: "Campus Token"<br>symbol: "CAMP" | None |
| **RewardDistributor** | token: `<CampusToken address>` | None |
| **ProblemManager** | identity: `<CampusIdentity address>` | 1. Call `setRewardDistributor(RewardDistributor)`<br>2. Call `setResolutionManager(ResolutionManager)` |
| **ResolutionManager** | identity: `<CampusIdentity address>`<br>problemManager: `<ProblemManager address>` | None |

**Critical Post-Deployment Steps:**
1. ✅ Grant MINTER_ROLE to RewardDistributor (in CampusToken)
2. ✅ Set RewardDistributor in ProblemManager
3. ✅ Set ProblemManager in RewardDistributor  
4. ✅ Set ResolutionManager in ProblemManager

**Testing Checklist:**
- [ ] Register student with CampusIdentity
- [ ] Report problem with ProblemManager → Should receive 1 token
- [ ] Vote on problem with ProblemManager → Should receive 0.1 tokens
- [ ] Resolve problem as authority with ResolutionManager → Should receive 5 tokens

---

## 🎯 Copy-Paste Checklist

When deploying in Remix, use this checklist:

1. Import OpenZeppelin contracts
2. Create all interface files
3. Create all contract files
4. Compile each contract
5. Deploy CampusIdentity → Save address
6. Deploy CampusToken("Campus Token", "CAMP") → Save address
7. Deploy RewardDistributor(tokenAddress) → Save address
8. Deploy ProblemManager(identityAddress) → Save address
9. Deploy ResolutionManager(identityAddress, problemManagerAddress) → Save address
10. In CampusToken: grantRole(MINTER_ROLE(), rewardDistributorAddress)
11. In ProblemManager: setRewardDistributor(rewardDistributorAddress)
12. In ProblemManager: setResolutionManager(resolutionManagerAddress)
13. In RewardDistributor: setProblemManager(problemManagerAddress)
14. Test the full flow!

**Estimated Total Gas:** ~3-5M gas (varies by network)

