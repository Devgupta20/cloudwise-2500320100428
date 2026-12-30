import { Pool } from "pg";

declare global {
  var __cloudwisePgPool: Pool | undefined;
  var __cloudwiseSchemaReady: Promise<void> | undefined;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "DATABASE_URL is not configured. Add a free Neon or Supabase Postgres connection string to environment variables."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

function isLocalDatabaseUrl(url: string): boolean {
  return (
    url.includes("localhost") ||
    url.includes("127.0.0.1") ||
    url.includes("sslmode=disable")
  );
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getPgPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new DatabaseNotConfiguredError();
  }

  if (!globalThis.__cloudwisePgPool) {
    globalThis.__cloudwisePgPool = new Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
      ssl: isLocalDatabaseUrl(connectionString)
        ? false
        : { rejectUnauthorized: false },
    });
  }

  return globalThis.__cloudwisePgPool;
}

export async function ensureSchema(): Promise<void> {
  const pool = getPgPool();
  if (!globalThis.__cloudwiseSchemaReady) {
    globalThis.__cloudwiseSchemaReady = (async () => {
      await pool.query(`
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
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
          ON scenarios (created_at DESC);
      `);
    })().catch((err) => {
      globalThis.__cloudwiseSchemaReady = undefined;
      throw err;
    });
  }
  await globalThis.__cloudwiseSchemaReady;
}
