import { useState, useEffect } from 'react';
import BlockchainService from './blockchainService';

export interface Problem {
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
}

export interface UserProfile {
  name: string;
  institution: string;
  verified: boolean;
}

export const useBlockchain = () => {
  const [service] = useState(() => new BlockchainService());
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tokenBalance, setTokenBalance] = useState('0');
  const [problems, setProblems] = useState<Problem[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isAuthority, setIsAuthority] = useState(false);
  const [isStudent, setIsStudent] = useState(false);

  // Legacy state for backward compatibility
  const [issues, setIssues] = useState<Array<{
    id: number;
    title: string;
    description: string;
    upvotes: string;
    downvotes: string;
    creator: string;
    createdAt: string;
  }>>([]);

  const connectWallet = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await service.connectWallet();
      setIsConnected(true);
      await Promise.all([
        getTokenBalance(),
        checkRegistrationStatus(),
        getProblems()
      ]);
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ========== CampusIdentity Functions ==========

  const registerStudent = async (name: string, institution: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await service.registerStudent(name, institution);
      await checkRegistrationStatus();
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const checkRegistrationStatus = async () => {
    try {
      const registered = await service.isRegistered();
      setIsRegistered(registered);
      
      if (registered) {
        const [profile, authority, student] = await Promise.all([
          service.getProfile(),
          service.isAuthority(),
          service.isStudent()
        ]);
        setUserProfile(profile);
        setIsAuthority(authority);
        setIsStudent(student);
      }
    } catch (err: unknown) {
      console.error('Error checking registration status:', err);
    }
  };

  // ========== ProblemManager Functions ==========

  const reportProblem = async (ipfsHash: string, category: string): Promise<number> => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('useBlockchain: Calling service.reportProblem with:', { ipfsHash, category });
      const problemId = await service.reportProblem(ipfsHash, category);
      console.log('useBlockchain: Received problem ID:', problemId);
      await Promise.all([
        getProblems(),
        getTokenBalance() // Refresh balance after reward
      ]);
      return problemId;
    } catch (err: unknown) {
      const error = err as Error;
      console.error('useBlockchain: reportProblem error:', error);
      setError(error.message);
      throw error; // Re-throw so caller can handle it
    } finally {
      setIsLoading(false);
    }
  };

  const voteOnProblem = async (problemId: number, vote: 1 | -1) => {
    setIsLoading(true);
    setError(null);
    try {
      await service.voteOnProblem(problemId, vote);
      await Promise.all([
        getProblems(),
        getTokenBalance() // Refresh balance after reward
      ]);
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getProblem = async (problemId: number): Promise<Problem | null> => {
    try {
      return await service.getProblem(problemId);
    } catch (err: unknown) {
      console.error('Error getting problem:', err);
      return null;
    }
  };

  const getProblems = async () => {
    try {
      const problemsList = await service.getAllProblems();
      setProblems(problemsList);
      
      // Also update legacy issues for backward compatibility
      const issuesList = await service.getIssues();
      setIssues(issuesList);
    } catch (err: unknown) {
      console.error('Error getting problems:', err);
    }
  };

  const getUserVote = async (problemId: number): Promise<number> => {
    try {
      return await service.getUserVote(problemId);
    } catch (err: unknown) {
      console.error('Error getting user vote:', err);
      return 0;
    }
  };

  // ========== ResolutionManager Functions ==========

  const submitResolution = async (problemId: number, proofIpfsHash: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await service.submitResolution(problemId, proofIpfsHash);
      await Promise.all([
        getProblems(),
        getTokenBalance() // Refresh balance after reward
      ]);
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ========== CampusToken Functions ==========

  const getTokenBalance = async () => {
    try {
      const balance = await service.getTokenBalance();
      setTokenBalance(balance);
    } catch (err: unknown) {
      console.error('Error getting token balance:', err);
    }
  };

  const transferTokens = async (to: string, amount: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await service.transferTokens(to, amount);
      await getTokenBalance();
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getTokenInfo = async () => {
    try {
      const [name, symbol] = await Promise.all([
        service.getTokenName(),
        service.getTokenSymbol()
      ]);
      return { name, symbol };
    } catch (err: unknown) {
      console.error('Error getting token info:', err);
      return { name: 'CAMP', symbol: 'CAMP' };
    }
  };

  // ========== RewardDistributor Functions ==========

  const getRewardInfo = async () => {
    try {
      const [reportReward, voteReward, resolutionReward] = await Promise.all([
        service.getReportReward(),
        service.getVoteReward(),
        service.getResolutionReward()
      ]);
      return { reportReward, voteReward, resolutionReward };
    } catch (err: unknown) {
      console.error('Error getting reward info:', err);
      return { reportReward: '1', voteReward: '0.1', resolutionReward: '5' };
    }
  };

  // ========== Legacy Functions (for backward compatibility) ==========

  const createIssue = async (title: string, description: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await service.createIssue(title, description);
      await getProblems();
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const upvoteIssue = async (issueId: number) => {
    await voteOnProblem(issueId, 1);
  };

  const downvoteIssue = async (issueId: number) => {
    await voteOnProblem(issueId, -1);
  };

  return {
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
    
    // Legacy (for backward compatibility)
    createIssue,
    upvoteIssue,
    downvoteIssue,
    issues
  };
};
