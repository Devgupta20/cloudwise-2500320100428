import { isDatabaseConfigured } from "@/lib/db";
import { listScenarios, type ScenarioSummary } from "@/lib/scenarios";
import { ScenariosListClient } from "@/components/ScenariosListClient";

export const dynamic = "force-dynamic";

export default async function ScenariosPage() {
  const dbConfigured = isDatabaseConfigured();
  let scenarios: ScenarioSummary[] = [];
  let dbError: string | undefined;

  if (dbConfigured) {
    try {
      scenarios = await listScenarios(50);
    } catch (err) {
      dbError =
        err instanceof Error
          ? err.message
          : "Unable to query Postgres scenarios table.";
    }
  }

  return (
    <ScenariosListClient
      initialScenarios={scenarios}
      dbConfigured={dbConfigured}
      dbError={dbError}
    />
  );
}
