# Blockchain Database Setup

## Quick Fix: Add Blockchain Columns to Posts Table

Run this SQL in your Supabase SQL Editor to add the required columns:

```sql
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_posts_blockchain_problem_id ON posts(blockchain_problem_id);
CREATE INDEX IF NOT EXISTS idx_posts_ipfs_hash ON posts(ipfs_hash);
CREATE INDEX IF NOT EXISTS idx_posts_resolved ON posts(resolved);
```

## Steps to Apply:

1. Go to your Supabase Dashboard
2. Navigate to SQL Editor
3. Paste the SQL above
4. Click "Run" to execute

## What These Columns Do:

- **blockchain_problem_id**: Links Supabase posts to blockchain problems
- **ipfs_hash**: Stores the IPFS CID where problem data is stored
- **resolved**: Boolean flag indicating if problem is resolved
- **resolved_at**: Timestamp when problem was resolved

## Alternative: Use the Migration File

You can also use the `database-migration-blockchain.sql` file in the project root and run it in Supabase SQL Editor.

