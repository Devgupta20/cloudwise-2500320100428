-- CloudWise PostgreSQL Schema (compatible with Neon Free & Supabase Free)
CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  users INTEGER NOT NULL,
  traffic_curve JSONB NOT NULL,
  storage_gb DOUBLE PRECISION NOT NULL,
  data_out_gb DOUBLE PRECISION NOT NULL,
  os_control_needed BOOLEAN NOT NULL,
  data_on_campus BOOLEAN NOT NULL,
  community_shared BOOLEAN NOT NULL DEFAULT FALSE,
  vm_size TEXT NOT NULL DEFAULT 'medium',
  recommended_service_model TEXT NOT NULL,
  recommended_deployment_model TEXT NOT NULL,
  cheapest_option_name TEXT NOT NULL,
  cheapest_monthly_inr DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);
