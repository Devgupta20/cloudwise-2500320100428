import Link from "next/link";
import { notFound } from "next/navigation";
import { isDatabaseConfigured } from "@/lib/db";
import { getScenarioById } from "@/lib/scenarios";
import { EstimateReportView } from "@/components/EstimateReportView";
import { ScenarioShareActions } from "@/components/ScenarioShareActions";

export const dynamic = "force-dynamic";

export default async function ShareableScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-2">
        <h1 className="text-lg font-bold text-amber-900">
          Database Not Configured
        </h1>
        <p className="text-sm text-amber-800">
          Connect a free Neon or Supabase Postgres database via{" "}
          <code className="font-mono">DATABASE_URL</code> to view saved
          scenario <code className="font-mono">{id}</code>.
        </p>
        <Link
          href="/"
          className="inline-block mt-2 text-xs font-semibold text-indigo-700 underline"
        >
          Return to Advisor
        </Link>
      </div>
    );
  }

  const scenario = await getScenarioById(id);
  if (!scenario) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <ScenarioShareActions scenarioId={scenario.id} scenarioName={scenario.name} />
      <EstimateReportView
        estimate={scenario.estimate}
        scenarioId={scenario.id}
        createdAt={scenario.createdAt}
      />
    </div>
  );
}
