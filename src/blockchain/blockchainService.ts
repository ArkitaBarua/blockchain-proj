import { ethers } from 'ethers';
import contractConfig from './contracts.json';

declare global {
  interface Window {
    ethereum: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

export class BlockchainService {
  private provider: ethers.Provider;
  private signer: ethers.Signer | null = null;
  private networkName: string = 'sepolia';

  constructor() {
    // Use Sepolia RPC - you can use public RPC or your own Infura/Alchemy key
    this.provider = new ethers.JsonRpcProvider('https://sepolia.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161');
  }

  async connectWallet(): Promise<string> {
    if (!window.ethereum) {
      throw new Error('MetaMask not found. Please install MetaMask.');
    }

    try {
      // Request account access
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' }) as string[];
      const account = accounts[0];
      
      if (!account) {
        throw new Error('No accounts found');
      }

      // Check if we're on Sepolia testnet (chainId: 11155111 = 0xaa36a7)
      const chainId = await window.ethereum.request({ method: 'eth_chainId' }) as string;
      const sepoliaChainId = '0xaa36a7'; // 11155111 in hex
      
      if (chainId !== sepoliaChainId) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: sepoliaChainId }],
          });
        } catch (switchError: unknown) {
          const error = switchError as { code: number };
          // If the network doesn't exist, add it
          if (error.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: sepoliaChainId,
                chainName: 'Sepolia',
                nativeCurrency: {
                  name: 'SepoliaETH',
                  symbol: 'ETH',
                  decimals: 18
                },
                rpcUrls: ['https://sepolia.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161'],
                blockExplorerUrls: ['https://sepolia.etherscan.io']
              }],
            });
          } else {
            throw new Error('Please switch to Sepolia testnet in MetaMask');
          }
        }
      }

      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      this.signer = await browserProvider.getSigner();
      return account;
    } catch (error) {
      console.error('Error connecting wallet:', error);
      throw error;
    }
  }

  private getContract(contractName: string) {
    const config = contractConfig.networks[this.networkName].contracts[contractName];
    if (!this.signer) {
      throw new Error('Wallet not connected');
    }
    if (!config) {
      throw new Error(`Contract ${contractName} not found in configuration`);
    }
    // Create contract with ABI - handle both string array and object array formats
    const abi = Array.isArray(config.abi) ? config.abi : [];
    return new ethers.Contract(config.address, abi, this.signer);
  }

  // ========== CampusIdentity Functions ==========
  
  async registerStudent(name: string, institution: string): Promise<void> {
    const campusIdentity = this.getContract('campusIdentity');
    const tx = await campusIdentity.registerStudent(name, institution);
    await tx.wait();
  }

  async isRegistered(address?: string): Promise<boolean> {
    const campusIdentity = this.getContract('campusIdentity');
    const userAddress = address || await this.signer!.getAddress();
    return await campusIdentity.isRegistered(userAddress);
  }

  async isAuthority(address?: string): Promise<boolean> {
    const campusIdentity = this.getContract('campusIdentity');
    const userAddress = address || await this.signer!.getAddress();
    return await campusIdentity.isAuthority(userAddress);
  }

  async isStudent(address?: string): Promise<boolean> {
    const campusIdentity = this.getContract('campusIdentity');
    const userAddress = address || await this.signer!.getAddress();
    return await campusIdentity.isStudent(userAddress);
  }

  async getProfile(address?: string): Promise<{ name: string; institution: string; verified: boolean }> {
    const campusIdentity = this.getContract('campusIdentity');
    const userAddress = address || await this.signer!.getAddress();
    return await campusIdentity.getProfile(userAddress);
  }

  // ========== ProblemManager Functions ==========

  async reportProblem(ipfsHash: string, category: string): Promise<number> {
    console.log('blockchainService: reportProblem called with:', { ipfsHash, category });
    
    if (!this.signer) {
      throw new Error('Wallet not connected. Please connect your wallet first.');
    }
    
    const problemManager = this.getContract('problemManager');
    console.log('blockchainService: Contract instance created');
    
    try {
      console.log('blockchainService: Calling reportProblem on contract...');
      const tx = await problemManager.reportProblem(ipfsHash, category);
      console.log('blockchainService: Transaction sent, waiting for confirmation...', tx.hash);
      
      const receipt = await tx.wait();
      console.log('blockchainService: Transaction confirmed:', receipt);
      console.log('blockchainService: Receipt logs:', receipt.logs);
      
      // Get the problem ID from the event
      let problemId: number | null = null;
      
      // Try to find ProblemReported event
      for (const log of receipt.logs || []) {
        try {
          // Try parsing with interface - need to format log correctly
          const logData = {
            topics: Array.isArray(log.topics) ? log.topics : (log as any).topics || [],
            data: log.data || (log as any).data || '0x'
          };
          const parsed = problemManager.interface.parseLog(logData);
          console.log('blockchainService: Parsed log:', parsed);
          if (parsed && parsed.name === 'ProblemReported') {
            problemId = Number(parsed.args.id);
            console.log('blockchainService: Problem ID from event:', problemId);
            break;
          }
        } catch (parseError) {
          // Try alternative parsing method - extract from topics directly
          try {
            if (log.topics && Array.isArray(log.topics) && log.topics.length >= 2) {
              // First topic is event signature hash, second is id (indexed uint256)
              const idHex = log.topics[1];
              problemId = parseInt(idHex, 16);
              console.log('blockchainService: Problem ID from topics:', problemId);
              break;
            }
          } catch (altError) {
            console.log('blockchainService: Could not parse log:', parseError);
            continue;
          }
        }
      }
      
      // Fallback: get nextProblemId - 1
      if (problemId === null) {
        console.log('blockchainService: Event not found, using fallback method');
        const nextId = await problemManager.nextProblemId();
        problemId = Number(nextId) - 1;
        console.log('blockchainService: Problem ID from nextProblemId:', problemId);
      }
      
      return problemId;
    } catch (error: any) {
      console.error('blockchainService: Error in reportProblem:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        data: error.data,
        reason: error.reason
      });
      throw error;
    }
  }

  async voteOnProblem(problemId: number, vote: 1 | -1): Promise<void> {
    const problemManager = this.getContract('problemManager');
    const tx = await problemManager.vote(problemId, vote);
    await tx.wait();
  }

  async getProblem(problemId: number): Promise<{
    id: number;
    reporter: string;
    ipfsHash: string;
    category: string;
    upvotes: number;
    downvotes: number;
    status: number; // 0 = Open, 1 = Resolved
    resolutionProof: string;
    resolver: string;
    createdAt: number;
    resolvedAt: number;
  }> {
    const problemManager = this.getContract('problemManager');
    const problem = await problemManager.getProblem(problemId);
    return {
      id: problem.id.toNumber(),
      reporter: problem.reporter,
      ipfsHash: problem.ipfsHash,
      category: problem.category,
      upvotes: problem.upvotes.toNumber(),
      downvotes: problem.downvotes.toNumber(),
      status: problem.status,
      resolutionProof: problem.resolutionProof,
      resolver: problem.resolver,
      createdAt: problem.createdAt.toNumber(),
      resolvedAt: problem.resolvedAt.toNumber()
    };
  }

  async getAllProblems(): Promise<Array<{
    id: number;
    reporter: string;
    ipfsHash: string;
    category: string;
    upvotes: number;
    downvotes: number;
    status: number;
    resolutionProof: string;
    resolver: string;
    createdAt: number;
    resolvedAt: number;
  }>> {
    const problemManager = this.getContract('problemManager');
    const nextId = await problemManager.nextProblemId();
    const problemCount = nextId.toNumber();
    const problems = [];

    for (let i = 0; i < problemCount; i++) {
      try {
        const problem = await this.getProblem(i);
        problems.push(problem);
      } catch (error) {
        // Skip if problem doesn't exist
        console.warn(`Problem ${i} not found, skipping`);
      }
    }

    return problems;
  }

  async getUserVote(problemId: number, address?: string): Promise<number> {
    const problemManager = this.getContract('problemManager');
    const userAddress = address || await this.signer!.getAddress();
    const vote = await problemManager.votes(problemId, userAddress);
    return vote.toNumber(); // Returns -1, 0, or 1
  }

  // ========== ResolutionManager Functions ==========

  async submitResolution(problemId: number, proofIpfsHash: string): Promise<void> {
    const resolutionManager = this.getContract('resolutionManager');
    const tx = await resolutionManager.submitResolution(problemId, proofIpfsHash);
    await tx.wait();
  }

  // ========== CampusToken Functions ==========

  async getTokenBalance(address?: string): Promise<string> {
    const campusToken = this.getContract('campusToken');
    const userAddress = address || await this.signer!.getAddress();
    const balance = await campusToken.balanceOf(userAddress);
    return ethers.formatEther(balance);
  }

  async getTokenName(): Promise<string> {
    const campusToken = this.getContract('campusToken');
    return await campusToken.name();
  }

  async getTokenSymbol(): Promise<string> {
    const campusToken = this.getContract('campusToken');
    return await campusToken.symbol();
  }

  async transferTokens(to: string, amount: string): Promise<void> {
    const campusToken = this.getContract('campusToken');
    const amountWei = ethers.parseEther(amount);
    const tx = await campusToken.transfer(to, amountWei);
    await tx.wait();
  }

  // ========== RewardDistributor Functions (View Only) ==========

  async getReportReward(): Promise<string> {
    const rewardDistributor = this.getContract('rewardDistributor');
    const reward = await rewardDistributor.reportReward();
    return ethers.formatEther(reward);
  }

  async getVoteReward(): Promise<string> {
    const rewardDistributor = this.getContract('rewardDistributor');
    const reward = await rewardDistributor.voteReward();
    return ethers.formatEther(reward);
  }

  async getResolutionReward(): Promise<string> {
    const rewardDistributor = this.getContract('rewardDistributor');
    const reward = await rewardDistributor.resolutionReward();
    return ethers.formatEther(reward);
  }

  // ========== Legacy Functions (for backward compatibility) ==========

  async createIssue(title: string, description: string): Promise<void> {
    // This is a legacy function - for new implementation, use reportProblem with IPFS
    // For now, we'll create a simple IPFS hash from the title and description
    // In production, you should upload to IPFS first
    const ipfsHash = `Qm${Buffer.from(title + description).toString('base64').substring(0, 44)}`;
    await this.reportProblem(ipfsHash, 'General');
  }

  async upvoteIssue(issueId: number): Promise<void> {
    await this.voteOnProblem(issueId, 1);
  }

  async downvoteIssue(issueId: number): Promise<void> {
    await this.voteOnProblem(issueId, -1);
  }

  async getIssues(): Promise<Array<{
    id: number;
    title: string;
    description: string;
    upvotes: string;
    downvotes: string;
    creator: string;
    createdAt: string;
  }>> {
    const problems = await this.getAllProblems();
    return problems.map(problem => ({
      id: problem.id,
      title: problem.category, // Using category as title for now
      description: problem.ipfsHash, // IPFS hash contains the description
      upvotes: problem.upvotes.toString(),
      downvotes: problem.downvotes.toString(),
      creator: problem.reporter,
      createdAt: new Date(problem.createdAt * 1000).toISOString()
    }));
  }
}

export default BlockchainService;
