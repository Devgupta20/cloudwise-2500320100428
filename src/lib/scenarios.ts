import crypto from "node:crypto";
import type { IaaSVmSize } from "@/config/cloudwise.config";
import type { WorkloadInput } from "@/lib/templates";
import { evaluateWorkload, type EstimateResult } from "@/lib/advisor";
import { ensureSchema, getPgPool } from "@/lib/db";

export interface ScenarioSummary {
  id: string;
  name: string;
  users: number;
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  communityShared: boolean;
  vmSize: IaaSVmSize;
  recommendedServiceModel: string;
  recommendedDeploymentModel: string;
  cheapestOptionName: string;
  cheapestMonthlyInr: number;
  shareUrl: string;
  createdAt: string;
}

export interface SavedScenarioDetail extends ScenarioSummary {
  estimate: EstimateResult;
}

interface ScenarioRow {
  id: string;
  name: string;
  users: number;
  traffic_curve: number[] | string;
  storage_gb: number;
  data_out_gb: number;
  os_control_needed: boolean;
  data_on_campus: boolean;
  community_shared: boolean;
  vm_size: string;
  recommended_service_model: string;
  recommended_deployment_model: string;
  cheapest_option_name: string;
  cheapest_monthly_inr: number;
  created_at: Date | string;
}

function generateScenarioId(): string {
  return `cw-${crypto.randomBytes(4).toString("hex")}`;
}

function parseVmSize(raw: string): IaaSVmSize {
  if (raw === "small" || raw === "medium" || raw === "large") {
    return raw;
  }
  return "medium";
}

function mapRowToInput(row: ScenarioRow): Required<WorkloadInput> {
  const curve =
    typeof row.traffic_curve === "string"
      ? (JSON.parse(row.traffic_curve) as number[])
      : row.traffic_curve;

  return {
    name: row.name,
    users: Number(row.users),
    trafficCurve: curve.map(Number),
    storageGb: Number(row.storage_gb),
    dataOutGb: Number(row.data_out_gb),
    osControlNeeded: Boolean(row.os_control_needed),
    dataOnCampus: Boolean(row.data_on_campus),
    communityShared: Boolean(row.community_shared),
    vmSize: parseVmSize(row.vm_size),
  };
}

function mapRowToSummary(row: ScenarioRow): ScenarioSummary {
  return {
    id: row.id,
    name: row.name,
    users: Number(row.users),
    storageGb: Number(row.storage_gb),
    dataOutGb: Number(row.data_out_gb),
    osControlNeeded: Boolean(row.os_control_needed),
    dataOnCampus: Boolean(row.data_on_campus),
    communityShared: Boolean(row.community_shared),
    vmSize: parseVmSize(row.vm_size),
    recommendedServiceModel: row.recommended_service_model,
    recommendedDeploymentModel: row.recommended_deployment_model,
    cheapestOptionName: row.cheapest_option_name,
    cheapestMonthlyInr: Number(row.cheapest_monthly_inr),
    shareUrl: `/scenario/${row.id}`,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function saveScenario(
  input: Required<WorkloadInput>
): Promise<SavedScenarioDetail> {
  await ensureSchema();
  const pool = getPgPool();
  const estimate = evaluateWorkload(input);
  const id = generateScenarioId();

  const result = await pool.query<ScenarioRow>(
    `
      INSERT INTO scenarios (
        id,
        name,
        users,
        traffic_curve,
        storage_gb,
        data_out_gb,
        os_control_needed,
        data_on_campus,
        community_shared,
        vm_size,
        recommended_service_model,
        recommended_deployment_model,
        cheapest_option_name,
        cheapest_monthly_inr
      )
      VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *
    `,
    [
      id,
      input.name,
      input.users,
      JSON.stringify(input.trafficCurve),
      input.storageGb,
      input.dataOutGb,
      input.osControlNeeded,
      input.dataOnCampus,
      input.communityShared,
      input.vmSize,
      estimate.recommendation.serviceModel,
      estimate.recommendation.deploymentModel,
      estimate.costComparison.cheapestOption.name,
      estimate.costComparison.cheapestOption.totalInr,
    ]
  );

  const row = result.rows[0];
  return {
    ...mapRowToSummary(row),
    estimate,
  };
}

export async function listScenarios(limit = 50): Promise<ScenarioSummary[]> {
  await ensureSchema();
  const pool = getPgPool();
  const clamped = Math.min(Math.max(1, Math.floor(limit)), 100);
  const result = await pool.query<ScenarioRow>(
    `
      SELECT
        id, name, users, storage_gb, data_out_gb,
        os_control_needed, data_on_campus, community_shared, vm_size,
        recommended_service_model, recommended_deployment_model,
        cheapest_option_name, cheapest_monthly_inr, created_at
      FROM scenarios
      ORDER BY created_at DESC
      LIMIT $1
    `,
    [clamped]
  );
  return result.rows.map(mapRowToSummary);
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioDetail | null> {
  await ensureSchema();
  const pool = getPgPool();
  const result = await pool.query<ScenarioRow>(
    `SELECT * FROM scenarios WHERE id = $1 LIMIT 1`,
    [id]
  );
  if (result.rowCount === 0) {
    return null;
  }
  const row = result.rows[0];
  const input = mapRowToInput(row);
  // Recompute dynamically against src/config/cloudwise.config.ts so live parameter updates apply uniformly
  const estimate = evaluateWorkload(input);
  return {
    ...mapRowToSummary(row),
    recommendedServiceModel: estimate.recommendation.serviceModel,
    recommendedDeploymentModel: estimate.recommendation.deploymentModel,
    cheapestOptionName: estimate.costComparison.cheapestOption.name,
    cheapestMonthlyInr: estimate.costComparison.cheapestOption.totalInr,
    estimate,
  };
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  await ensureSchema();
  const pool = getPgPool();
  const result = await pool.query(`DELETE FROM scenarios WHERE id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}
