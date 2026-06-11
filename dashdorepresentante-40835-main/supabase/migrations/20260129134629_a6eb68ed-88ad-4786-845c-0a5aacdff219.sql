-- Create access_logs table for tracking user logins
CREATE TABLE public.access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_name TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  device_info TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.access_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Allow anonymous insert (any user can log their access)
CREATE POLICY "Allow anonymous insert" 
  ON public.access_logs 
  FOR INSERT 
  WITH CHECK (true);

-- Policy: Allow anonymous select (frontend will restrict to Master user only)
CREATE POLICY "Allow anonymous select" 
  ON public.access_logs 
  FOR SELECT 
  USING (true);

-- Indexes for better query performance
CREATE INDEX idx_access_logs_timestamp ON public.access_logs(timestamp DESC);
CREATE INDEX idx_access_logs_user_name ON public.access_logs(user_name);