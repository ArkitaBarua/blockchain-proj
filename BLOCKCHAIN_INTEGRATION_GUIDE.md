# Blockchain Integration Guide

## ✅ Completed Integration

All Campus Management System smart contracts have been successfully integrated with your frontend application.

### Contract Addresses (Sepolia Testnet)

- **CampusIdentity**: `0xAcbbF706Db8Ca72EBAA17C5db50e8EBc80F0B9b9`
- **CampusToken**: `0x333c76955df977391d6662690EbA7a2245675164`
- **RewardDistributor**: `0xE5383fDFCa7fB3569002DAE271AD088dFFbC8223`
- **ProblemManager**: `0xc3075eE13E2c369f1f3DF2F177CC96a0fC57EDfD`
- **ResolutionManager**: `0xff0378832Ed30EDCaE12c8173B4f96B90E0eBB67`

### Network Configuration

- **Network**: Sepolia Testnet
- **Chain ID**: 11155111 (0xaa36a7)
- **Currency**: SepoliaETH
- **RPC URL**: `https://sepolia.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161`
- **Explorer**: `https://sepolia.etherscan.io`

## 📚 Available Functions

### Using the `useBlockchain` Hook

```typescript
import { useBlockchain } from '@/blockchain/useBlockchain';

const MyComponent = () => {
  const {
    // Connection
    connectWallet,
    isConnected,
    isLoading,
    error,
    
    // CampusIdentity
    registerStudent,
    isRegistered,
    isAuthority,
    isStudent,
    userProfile,
    checkRegistrationStatus,
    
    // ProblemManager
    reportProblem,
    voteOnProblem,
    getProblem,
    getProblems,
    problems,
    getUserVote,
    
    // ResolutionManager
    submitResolution,
    
    // CampusToken
    getTokenBalance,
    tokenBalance,
    transferTokens,
    getTokenInfo,
    
    // RewardDistributor
    getRewardInfo,
  } = useBlockchain();
  
  // Your component code...
};
```

## 🔄 Integration Workflow

### 1. Connect Wallet

```typescript
const handleConnect = async () => {
  try {
    await connectWallet();
    // Wallet connected, user can now interact with contracts
  } catch (error) {
    console.error('Failed to connect wallet:', error);
  }
};
```

### 2. Register as Student

```typescript
const handleRegister = async () => {
  if (!isRegistered) {
    await registerStudent('John Doe', 'University Name');
    // User is now registered and can report problems
  }
};
```

### 3. Report a Problem

**Important**: The `reportProblem` function requires an IPFS hash. You need to:
1. Upload your problem data (title, description, images) to IPFS
2. Get the IPFS CID (hash)
3. Call `reportProblem` with the hash and category

```typescript
// Example: After uploading to IPFS
const ipfsHash = 'QmYourIPFSHashHere...';
const category = 'Infrastructure';

await reportProblem(ipfsHash, category);
// User receives 1 CAMP token as reward
```

### 4. Vote on Problems

```typescript
// Upvote (vote = 1)
await voteOnProblem(problemId, 1);
// User receives 0.1 CAMP token as reward

// Downvote (vote = -1)
await voteOnProblem(problemId, -1);
// User receives 0.1 CAMP token as reward
```

### 5. Resolve Problems (Authority Only)

```typescript
if (isAuthority) {
  const proofIpfsHash = 'QmProofHashHere...';
  await submitResolution(problemId, proofIpfsHash);
  // Authority receives 5 CAMP tokens as reward
}
```

### 6. Check Token Balance

```typescript
// Balance is automatically updated after transactions
console.log(`Token Balance: ${tokenBalance} CAMP`);

// Or manually refresh
await getTokenBalance();
```

## 🎯 Example: Complete Integration in HomePage

Here's how you can integrate blockchain functionality into your HomePage:

```typescript
import { useBlockchain } from '@/blockchain/useBlockchain';
import { useEffect, useState } from 'react';

const HomePage = () => {
  const {
    connectWallet,
    isConnected,
    registerStudent,
    isRegistered,
    reportProblem,
    voteOnProblem,
    problems,
    getProblems,
    tokenBalance,
    isLoading
  } = useBlockchain();
  
  const [userName, setUserName] = useState('');
  const [userInstitution, setUserInstitution] = useState('');
  
  useEffect(() => {
    if (isConnected && !isRegistered) {
      // Prompt user to register
      // Show registration modal
    }
  }, [isConnected, isRegistered]);
  
  const handleSubmitProblem = async (ipfsHash: string, category: string) => {
    if (!isRegistered) {
      // First register the user
      await registerStudent(userName, userInstitution);
    }
    
    // Then report the problem
    await reportProblem(ipfsHash, category);
  };
  
  const handleVote = async (problemId: number, vote: 1 | -1) => {
    await voteOnProblem(problemId, vote);
  };
  
  // Fetch problems on mount
  useEffect(() => {
    if (isConnected) {
      getProblems();
    }
  }, [isConnected]);
  
  return (
    <div>
      {!isConnected && (
        <button onClick={connectWallet}>Connect Wallet</button>
      )}
      
      {isConnected && (
        <>
          <div>Token Balance: {tokenBalance} CAMP</div>
          <div>Registered: {isRegistered ? 'Yes' : 'No'}</div>
          
          {problems.map(problem => (
            <div key={problem.id}>
              <h3>{problem.category}</h3>
              <p>IPFS: {problem.ipfsHash}</p>
              <p>Upvotes: {problem.upvotes} | Downvotes: {problem.downvotes}</p>
              <button onClick={() => handleVote(problem.id, 1)}>Upvote</button>
              <button onClick={() => handleVote(problem.id, -1)}>Downvote</button>
            </div>
          ))}
        </>
      )}
    </div>
  );
};
```

## 📝 IPFS Integration

Since `reportProblem` requires IPFS hashes, you'll need to integrate an IPFS service. Here are some options:

### Option 1: Pinata (Recommended for Production)

```typescript
import axios from 'axios';

const uploadToIPFS = async (data: {
  title: string;
  description: string;
  image?: File;
  location: string;
  category: string;
}) => {
  const formData = new FormData();
  formData.append('data', JSON.stringify(data));
  
  if (data.image) {
    formData.append('file', data.image);
  }
  
  const response = await axios.post(
    'https://api.pinata.cloud/pinning/pinFileToIPFS',
    formData,
    {
      headers: {
        'pinata_api_key': 'YOUR_PINATA_API_KEY',
        'pinata_secret_api_key': 'YOUR_PINATA_SECRET_KEY',
      }
    }
  );
  
  return response.data.IpfsHash;
};
```

### Option 2: Web3.Storage

```typescript
import { Web3Storage } from 'web3.storage';

const uploadToIPFS = async (data: any) => {
  const client = new Web3Storage({ token: 'YOUR_WEB3_STORAGE_TOKEN' });
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const file = new File([blob], 'problem.json');
  const cid = await client.put([file]);
  return cid;
};
```

### Option 3: NFT.Storage

```typescript
import { NFTStorage, File } from 'nft.storage';

const uploadToIPFS = async (data: any) => {
  const client = new NFTStorage({ token: 'YOUR_NFT_STORAGE_TOKEN' });
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const file = new File([blob], 'problem.json');
  const cid = await client.storeBlob(file);
  return cid;
};
```

## 🔐 Token Rewards

The system automatically distributes tokens:

- **Report Problem**: 1 CAMP token
- **Vote on Problem**: 0.1 CAMP token (once per problem)
- **Resolve Problem** (Authority): 5 CAMP tokens

Tokens are minted automatically by the RewardDistributor contract when actions occur.

## ⚠️ Important Notes

1. **Network**: Make sure users are on Sepolia testnet. The app will automatically prompt to switch.

2. **Registration**: Users must register with `registerStudent` before they can report problems or vote.

3. **IPFS Required**: Problem reporting requires IPFS hashes. You cannot store full data on-chain (too expensive).

4. **Authority Role**: Only addresses with AUTHORITY_ROLE can resolve problems. This must be set by the contract owner.

5. **Gas Fees**: Users need SepoliaETH to pay for transactions. Make sure they have test ETH.

## 🧪 Testing Checklist

- [ ] Connect wallet to Sepolia testnet
- [ ] Register as a student
- [ ] Upload problem data to IPFS
- [ ] Report a problem (should receive 1 token)
- [ ] Vote on a problem (should receive 0.1 tokens)
- [ ] Check token balance
- [ ] (If authority) Resolve a problem (should receive 5 tokens)

## 🐛 Troubleshooting

### "Wallet not connected"
- Make sure MetaMask is installed
- Call `connectWallet()` first

### "Caller not registered"
- User must call `registerStudent()` first

### "Only authority" error
- Only addresses with AUTHORITY_ROLE can resolve problems
- Contact contract owner to grant authority role

### "Network mismatch"
- App will automatically prompt to switch to Sepolia
- Make sure you have Sepolia testnet added in MetaMask

### "Insufficient funds"
- User needs SepoliaETH for gas fees
- Get test ETH from: https://sepoliafaucet.com/

## 📞 Support

If you encounter issues:
1. Check the browser console for error messages
2. Verify contract addresses are correct
3. Ensure you're on Sepolia testnet
4. Check that contracts are properly configured (see REMIX_DEPLOYMENT_GUIDE.md)

