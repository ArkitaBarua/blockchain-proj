/**
 * IPFS Upload Utility
 * 
 * This utility provides a simple way to upload data to IPFS.
 * For production, you should use a service like Pinata, Web3.Storage, or NFT.Storage
 */

/**
 * Upload data to IPFS using a simple approach
 * For now, we'll create a hash-like string. In production, use a real IPFS service.
 * 
 * @param data - The data object to upload
 * @returns IPFS hash (CID)
 */
export const uploadToIPFS = async (data: {
  title: string;
  description: string;
  imageUrl?: string | null;
  location: string;
  category: string;
  latitude?: number | null;
  longitude?: number | null;
  timestamp: string;
}): Promise<string> => {
  try {
    // For development: Create a deterministic hash-like string
    // In production, replace this with actual IPFS upload (Pinata, Web3.Storage, etc.)
    const dataString = JSON.stringify(data);
    const hash = await createHash(dataString);
    
    // Format as IPFS CID (Qm... format)
    return `Qm${hash.substring(0, 44)}`;
  } catch (error) {
    console.error('Error uploading to IPFS:', error);
    // Fallback: create a simple hash from timestamp
    const timestamp = Date.now().toString();
    return `Qm${btoa(timestamp).substring(0, 44)}`;
  }
};

/**
 * Create a simple hash from string data
 */
const createHash = async (data: string): Promise<string> => {
  // Use Web Crypto API for hashing
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
};

/**
 * Upload to IPFS using Pinata (Production-ready)
 * Uncomment and configure this when you have Pinata API keys
 */
/*
import axios from 'axios';

export const uploadToIPFSWithPinata = async (data: {
  title: string;
  description: string;
  imageUrl?: string | null;
  location: string;
  category: string;
  latitude?: number | null;
  longitude?: number | null;
  timestamp: string;
}): Promise<string> => {
  const PINATA_API_KEY = import.meta.env.VITE_PINATA_API_KEY;
  const PINATA_SECRET_KEY = import.meta.env.VITE_PINATA_SECRET_KEY;

  if (!PINATA_API_KEY || !PINATA_SECRET_KEY) {
    throw new Error('Pinata API keys not configured');
  }

  const formData = new FormData();
  const jsonData = JSON.stringify(data);
  const blob = new Blob([jsonData], { type: 'application/json' });
  formData.append('file', blob, 'problem.json');

  const response = await axios.post(
    'https://api.pinata.cloud/pinning/pinFileToIPFS',
    formData,
    {
      headers: {
        'pinata_api_key': PINATA_API_KEY,
        'pinata_secret_api_key': PINATA_SECRET_KEY,
      }
    }
  );

  return response.data.IpfsHash;
};
*/

