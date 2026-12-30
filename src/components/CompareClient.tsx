"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, GitCompare, ExternalLink } from "lucide-react";
import type { SavedScenarioDetail, ScenarioSummary } from "@/lib/scenarios";

interface CompareClientProps {
  summaries: ScenarioSummary[];
  initialScenarioA: SavedScenarioDetail | null;
  initialScenarioB: SavedScenarioDetail | null;
  dbConfigured: boolean;
}

function formatDeltaInr(a: number, b: number): string {
  const diff = Math.round((b - a) * 100) / 100;
  if (diff === 0) return "₹0";
  const sign = diff > 0 ? "+" : "-";
  return `${sign}₹${Math.abs(diff).toLocaleString("en-IN")}`;
}

export function CompareClient({
  summaries,
  initialScenarioA,
  initialScenarioB,
  dbConfigured,
}: CompareClientProps) {
  const router = useRouter();
  const [idA, setIdA] = useState(initialScenarioA?.id ?? "");
  const [idB, setIdB] = useState(initialScenarioB?.id ?? "");
  const [scenarioA, setScenarioA] = useState<SavedScenarioDetail | null>(
    initialScenarioA
  );
  const [scenarioB, setScenarioB] = useState<SavedScenarioDetail | null>(
    initialScenarioB
  );
  const [loadingSide, setLoadingSide] = useState<"A" | "B" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadScenario = async (side: "A" | "B", selectedId: string) => {
    const nextA = side === "A" ? selectedId : idA;
    const nextB = side === "B" ? selectedId : idB;
    if (side === "A") setIdA(selectedId);
    else setIdB(selectedId);

    const params = new URLSearchParams();
    if (nextA) params.set("a", nextA);
    if (nextB) params.set("b", nextB);
    router.replace(`/compare${params.toString() ? `?${params.toString()}` : ""}`);

    if (!selectedId) {
      if (side === "A") setScenarioA(null);
      else setScenarioB(null);
      return;
    }

    setError(null);
    setLoadingSide(side);
    try {
      const res = await fetch(`/api/scenarios/${selectedId}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to fetch scenario.");
        return;
      }
      if (side === "A") setScenarioA(data.scenario as SavedScenarioDetail);
      else setScenarioB(data.scenario as SavedScenarioDetail);
    } catch {
      setError("Network error while loading scenario.");
    } finally {
      setLoadingSide(null);
    }
  };

  const handleSwap = () => {
    const prevA = scenarioA;
    const prevB = scenarioB;
    const prevIdA = idA;
    const prevIdB = idB;
    setScenarioA(prevB);
    setScenarioB(prevA);
    setIdA(prevIdB);
    setIdB(prevIdA);
    const params = new URLSearchParams();
    if (prevIdB) params.set("a", prevIdB);
    if (prevIdA) params.set("b", prevIdA);
    router.replace(`/compare${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const estA = scenarioA?.estimate;
  const estB = scenarioB?.estimate;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <GitCompare className="h-7 w-7 text-indigo-600" />
            Side-by-Side Scenario Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare any two saved cloud workloads across recommendations,
            monthly costs, elasticity waste, SLA breaches, and break-even horizon.
          </p>
        </div>
        {scenarioA && scenarioB && (
          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Swap A &amp; B
          </button>
        )}
      </div>

      {!dbConfigured ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          Connect a free Neon or Supabase Postgres database via{" "}
          <code className="font-mono">DATABASE_URL</code> to save and compare
          scenarios.
        </div>
      ) : summaries.length < 2 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            You currently have {summaries.length} saved scenario
            {summaries.length === 1 ? "" : "s"}. Save at least 2 scenarios to
            compare them side by side.
          </p>
          <Link
            href="/"
            className="inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Create &amp; Save Scenarios on Advisor
          </Link>
        </div>
      ) : (
        <>
          {/* Scenario Selectors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-indigo-700 mb-1.5">
                Scenario A (Baseline)
              </label>
              <select
                value={idA}
                onChange={(e) => loadScenario("A", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Select Scenario A...</option>
                {summaries.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommendedServiceModel} · ₹
                    {s.cheapestMonthlyInr.toLocaleString("en-IN")}/mo)
                  </option>
                ))}
              </select>
              {loadingSide === "A" && (
                <p className="mt-1 text-xs text-slate-500">Loading A...</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1.5">
                Scenario B (Candidate)
              </label>
              <select
                value={idB}
                onChange={(e) => loadScenario("B", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Select Scenario B...</option>
                {summaries.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommendedServiceModel} · ₹
                    {s.cheapestMonthlyInr.toLocaleString("en-IN")}/mo)
                  </option>
                ))}
              </select>
              {loadingSide === "B" && (
                <p className="mt-1 text-xs text-slate-500">Loading B...</p>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {error}
            </div>
          )}

          {estA && estB && scenarioA && scenarioB && (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5 font-semibold w-56">Metric</th>
                    <th className="py-3.5 px-5 font-semibold text-indigo-800">
                      <div className="flex items-center justify-between gap-2">
                        <span>{scenarioA.name}</span>
                        <Link
                          href={scenarioA.shareUrl}
                          className="text-indigo-600 hover:underline inline-flex items-center gap-0.5 normal-case font-mono"
                        >
                          {scenarioA.id}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    </th>
                    <th className="py-3.5 px-5 font-semibold text-emerald-800">
                      <div className="flex items-center justify-between gap-2">
                        <span>{scenarioB.name}</span>
                        <Link
                          href={scenarioB.shareUrl}
                          className="text-emerald-700 hover:underline inline-flex items-center gap-0.5 normal-case font-mono"
                        >
                          {scenarioB.id}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    </th>
                    <th className="py-3.5 px-5 font-semibold text-right">
                      Delta (B vs A)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 px-5 font-medium text-slate-600">
                      Recommended Model
                    </td>
                    <td className="py-3 px-5 font-semibold text-slate-900">
                      {estA.recommendation.headline}
                    </td>
                    <td className="py-3 px-5 font-semibold text-slate-900">
                      {estB.recommendation.headline}
                    </td>
                    <td className="py-3 px-5 text-right text-xs text-slate-500">
                      {estA.recommendation.headline ===
                      estB.recommendation.headline
                        ? "Same"
                        : "Different"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-5 font-medium text-slate-600">
                      Users / Storage / Transfer
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-700">
                      {estA.input.users.toLocaleString("en-IN")} users ·{" "}
                      {estA.input.storageGb} GB · {estA.input.dataOutGb} GB out
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-700">
                      {estB.input.users.toLocaleString("en-IN")} users ·{" "}
                      {estB.input.storageGb} GB · {estB.input.dataOutGb} GB out
                    </td>
                    <td className="py-3 px-5 text-right text-xs text-slate-500">
                      {estB.input.users - estA.input.users >= 0 ? "+" : ""}
                      {estB.input.users - estA.input.users} users
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-5 font-medium text-slate-600">
                      Peak Traffic / Peak Instances
                    </td>
                    <td className="py-3 px-5 tabular-nums">
                      {Math.max(...estA.input.trafficCurve)} req/s (
                      {estA.elasticity.peakNeededInstances}×{" "}
                      {estA.input.vmSize.toUpperCase()})
                    </td>
                    <td className="py-3 px-5 tabular-nums">
                      {Math.max(...estB.input.trafficCurve)} req/s (
                      {estB.elasticity.peakNeededInstances}×{" "}
                      {estB.input.vmSize.toUpperCase()})
                    </td>
                    <td className="py-3 px-5 text-right tabular-nums text-xs text-slate-600">
                      {Math.max(...estB.input.trafficCurve) -
                        Math.max(...estA.input.trafficCurve) >=
                      0
                        ? "+"
                        : ""}
                      {Math.max(...estB.input.trafficCurve) -
                        Math.max(...estA.input.trafficCurve)}{" "}
                      req/s
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-5 font-medium text-slate-600">
                      Cheapest Monthly Option
                    </td>
                    <td className="py-3 px-5 font-bold text-slate-900 tabular-nums">
                      ₹
                      {estA.costComparison.cheapestOption.totalInr.toLocaleString(
                        "en-IN"
                      )}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        ({estA.costComparison.cheapestOption.name})
                      </span>
                    </td>
                    <td className="py-3 px-5 font-bold text-slate-900 tabular-nums">
                      ₹
                      {estB.costComparison.cheapestOption.totalInr.toLocaleString(
                        "en-IN"
                      )}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        ({estB.costComparison.cheapestOption.name})
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right font-semibold tabular-nums">
                      {formatDeltaInr(
                        estA.costComparison.cheapestOption.totalInr,
                        estB.costComparison.cheapestOption.totalInr
                      )}
                    </td>
                  </tr>

                  {estA.costComparison.options.map((optA, idx) => {
                    const optB = estB.costComparison.options[idx];
                    return (
                      <tr key={optA.id} className="bg-slate-50/30">
                        <td className="py-2.5 px-5 text-xs font-semibold text-slate-700">
                          {optA.name.split(" (")[0]} Total
                        </td>
                        <td className="py-2.5 px-5 tabular-nums text-xs">
                          <strong>
                            ₹{optA.totalInr.toLocaleString("en-IN")}
                          </strong>{" "}
                          <span className="text-slate-400">
                            (C: ₹{optA.computeInr} · S: ₹{optA.storageInr} · T:
                            ₹{optA.transferInr})
                          </span>
                        </td>
                        <td className="py-2.5 px-5 tabular-nums text-xs">
                          <strong>
                            ₹{optB.totalInr.toLocaleString("en-IN")}
                          </strong>{" "}
                          <span className="text-slate-400">
                            (C: ₹{optB.computeInr} · S: ₹{optB.storageInr} · T:
                            ₹{optB.transferInr})
                          </span>
                        </td>
                        <td className="py-2.5 px-5 text-right tabular-nums text-xs font-medium text-slate-700">
                          {formatDeltaInr(optA.totalInr, optB.totalInr)}
                        </td>
                      </tr>
                    );
                  })}

                  <tr>
                    <td className="py-3 px-5 font-medium text-slate-600">
                      Over-Provisioning Waste
                    </td>
                    <td className="py-3 px-5 tabular-nums">
                      {estA.elasticity.overProvisioningWastePct}% (saves ₹
                      {estA.elasticity.moneySavedByScalingInr.toLocaleString(
                        "en-IN"
                      )}
                      )
                    </td>
                    <td className="py-3 px-5 tabular-nums">
                      {estB.elasticity.overProvisioningWastePct}% (saves ₹
                      {estB.elasticity.moneySavedByScalingInr.toLocaleString(
                        "en-IN"
                      )}
                      )
                    </td>
                    <td className="py-3 px-5 text-right tabular-nums text-xs text-slate-600">
                      {(
                        estB.elasticity.overProvisioningWastePct -
                        estA.elasticity.overProvisioningWastePct
                      ).toFixed(1)}
                      %
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-5 font-medium text-slate-600">
                      SLA Breach Hours (1h delay)
                    </td>
                    <td className="py-3 px-5 text-xs">
                      {estA.elasticity.slaBreachHours.length} hr(s){" "}
                      {estA.elasticity.slaBreachLabels.length > 0 &&
                        `(${estA.elasticity.slaBreachLabels.join(", ")})`}
                    </td>
                    <td className="py-3 px-5 text-xs">
                      {estB.elasticity.slaBreachHours.length} hr(s){" "}
                      {estB.elasticity.slaBreachLabels.length > 0 &&
                        `(${estB.elasticity.slaBreachLabels.join(", ")})`}
                    </td>
                    <td className="py-3 px-5 text-right tabular-nums text-xs">
                      {estB.elasticity.slaBreachHours.length -
                        estA.elasticity.slaBreachHours.length}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-5 font-medium text-slate-600">
                      On-Premise Break-Even
                    </td>
                    <td className="py-3 px-5 text-xs">
                      {estA.breakEven.breakEvenMonth
                        ? `Month ${estA.breakEven.breakEvenMonth}`
                        : "Cloud always cheaper"}
                    </td>
                    <td className="py-3 px-5 text-xs">
                      {estB.breakEven.breakEvenMonth
                        ? `Month ${estB.breakEven.breakEvenMonth}`
                        : "Cloud always cheaper"}
                    </td>
                    <td className="py-3 px-5 text-right text-xs text-slate-500">
                      –
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
