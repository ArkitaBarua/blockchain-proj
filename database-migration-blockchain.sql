-- Migration: Add blockchain integration columns to posts table
-- Run this in your Supabase SQL editor

-- Add blockchain_problem_id column (nullable, stores the problem ID from blockchain)
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS blockchain_problem_id INTEGER;

-- Add ipfs_hash column (nullable, stores the IPFS CID for problem data)
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS ipfs_hash TEXT;

-- Add resolved and resolved_at columns for tracking resolutions
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS resolved BOOLEAN DEFAULT FALSE;

ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE;

-- Create index on blockchain_problem_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_posts_blockchain_problem_id ON posts(blockchain_problem_id);

-- Create index on ipfs_hash for faster lookups
CREATE INDEX IF NOT EXISTS idx_posts_ipfs_hash ON posts(ipfs_hash);

-- Create index on resolved status
CREATE INDEX IF NOT EXISTS idx_posts_resolved ON posts(resolved);

