# Quick Database Fix

## ⚠️ IMPORTANT: Run This SQL Now

Your blockchain transaction succeeded, but the database is missing required columns. Run this SQL in your Supabase SQL Editor:

```sql
-- Add blockchain integration columns to posts table
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS blockchain_problem_id INTEGER;

ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS ipfs_hash TEXT;

ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS resolved BOOLEAN DEFAULT FALSE;

ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_posts_blockchain_problem_id ON posts(blockchain_problem_id);
CREATE INDEX IF NOT EXISTS idx_posts_ipfs_hash ON posts(ipfs_hash);
CREATE INDEX IF NOT EXISTS idx_posts_resolved ON posts(resolved);
```

## Steps:

1. Go to your Supabase Dashboard
2. Click on "SQL Editor" in the left sidebar
3. Paste the SQL above
4. Click "Run" (or press Ctrl+Enter)
5. Wait for success message
6. Try posting again!

## What This Does:

- Adds `blockchain_problem_id` - Links posts to blockchain problems
- Adds `ipfs_hash` - Stores IPFS CID for problem data
- Adds `resolved` and `resolved_at` - Tracks problem resolution
- Creates indexes for better performance

After running this, your posts will be fully integrated with the blockchain!

