import { isDatabaseConfigured } from "@/lib/db";
import {
  getScenarioById,
  listScenarios,
  type SavedScenarioDetail,
  type ScenarioSummary,
} from "@/lib/scenarios";
import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  const dbConfigured = isDatabaseConfigured();
  let summaries: ScenarioSummary[] = [];
  let initialScenarioA: SavedScenarioDetail | null = null;
  let initialScenarioB: SavedScenarioDetail | null = null;

  if (dbConfigured) {
    try {
      summaries = await listScenarios(50);
      const idA = a || summaries[0]?.id;
      const idB = b || summaries[1]?.id;
      if (idA) {
        initialScenarioA = await getScenarioById(idA);
      }
      if (idB) {
        initialScenarioB = await getScenarioById(idB);
      }
    } catch {
      // Handled gracefully by client empty state
    }
  }

  return (
    <CompareClient
      summaries={summaries}
      initialScenarioA={initialScenarioA}
      initialScenarioB={initialScenarioB}
      dbConfigured={dbConfigured}
    />
  );
}
