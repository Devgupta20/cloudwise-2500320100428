"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  IndianRupee,
  Layers,
  ShieldCheck,
  TrendingDown,
  Sparkles,
  Scale,
} from "lucide-react";
import type { EstimateResult } from "@/lib/advisor";
import { HACKATHON_IDENTITY } from "@/config/cloudwise.config";
import { CostComparisonChart } from "@/components/charts/CostComparisonChart";
import { ElasticityChart } from "@/components/charts/ElasticityChart";
import { BreakEvenChart } from "@/components/charts/BreakEvenChart";

interface EstimateReportViewProps {
  estimate: EstimateResult;
  scenarioId?: string;
  createdAt?: string;
}

export function EstimateReportView({
  estimate,
  scenarioId,
  createdAt,
}: EstimateReportViewProps) {
  const {
    input,
    systemParameters,
    recommendation,
    costComparison,
    elasticity,
    breakEven,
  } = estimate;

  const breachPoints = elasticity.hourly.filter((h) => h.isSlaBreach);

  const handleExportPdf = () => {
    const previousTitle = document.title;
    document.title = `CloudWise_Report_${input.name.replace(/[^a-zA-Z0-9_-]+/g, "_")}`;
    window.print();
    setTimeout(() => {
      document.title = previousTitle;
    }, 300);
  };

  return (
    <div className="space-y-6">
      {/* Print-only executive report masthead */}
      <div className="print-only border-b-2 border-indigo-600 pb-4 mb-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              CloudWise Architecture &amp; FinOps Report
            </p>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
              {input.name}
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Users: {input.users.toLocaleString("en-IN")} · Storage:{" "}
              {input.storageGb} GB · Transfer Out: {input.dataOutGb} GB · OS
              Control: {input.osControlNeeded ? "Yes" : "No"} · On-Campus Data:{" "}
              {input.dataOnCampus ? "Yes" : "No"}
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              {HACKATHON_IDENTITY.studentName} ({HACKATHON_IDENTITY.rollNo})
            </p>
            <p>{HACKATHON_IDENTITY.section} · ABES Cloud Rate Card</p>
            {scenarioId && <p className="font-mono">ID: {scenarioId}</p>}
          </div>
        </div>
      </div>

      {/* Recommendation Hero Banner */}
      <section className="print-break-inside-avoid print-shadow-none rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5" />
                Recommended Architecture
              </span>
              {recommendation.triggeredRuleIds.map((ruleId) => (
                <Link
                  key={ruleId}
                  href="/how-we-decide"
                  className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-mono font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-50"
                >
                  Rule {ruleId}
                </Link>
              ))}
              {createdAt && (
                <span className="text-xs text-slate-500">
                  Saved {new Date(createdAt).toLocaleString()}
                </span>
              )}
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {recommendation.headline}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Best-fit pricing plan:{" "}
                <strong className="font-semibold text-slate-900">
                  {recommendation.recommendedPricingPlan}
                </strong>{" "}
                · Peak-to-average ratio:{" "}
                <strong className="font-semibold text-slate-900">
                  {recommendation.peakToAvgRatio}x
                </strong>
              </p>
            </div>

            <ul className="space-y-2 pt-1">
              {recommendation.reasons.map((reason, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-sm text-slate-700"
                >
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="no-print flex flex-wrap lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Export PDF Report
            </button>
            <Link
              href="/how-we-decide"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              View All Decision Rules
            </Link>
          </div>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section className="print-break-inside-avoid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print-shadow-none">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Cheapest Monthly Total</span>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            ₹{costComparison.cheapestOption.totalInr.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium truncate">
            {costComparison.cheapestOption.name}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print-shadow-none">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Over-Provisioning Waste</span>
            <TrendingDown className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {elasticity.overProvisioningWastePct}%
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Saves{" "}
            <strong className="text-emerald-700">
              ₹{elasticity.moneySavedByScalingInr.toLocaleString("en-IN")}/mo
            </strong>{" "}
            vs fixed peak
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print-shadow-none">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Scale-Up SLA Breaches</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                breachPoints.length > 0 ? "text-rose-600" : "text-emerald-600"
              }`}
            />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {breachPoints.length}{" "}
            <span className="text-sm font-medium text-slate-500">
              hr{breachPoints.length === 1 ? "" : "s"}/day
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-600 truncate">
            {breachPoints.length > 0
              ? `At ${elasticity.slaBreachLabels.join(", ")}`
              : "Zero breaches with 1h delay"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print-shadow-none">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>On-Premise Break-Even</span>
            <Scale className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {breakEven.breakEvenMonth !== null
              ? `Month ${breakEven.breakEvenMonth}`
              : "Cloud Wins"}
          </p>
          <p className="mt-1 text-xs text-slate-600 truncate">
            {breakEven.exactBreakEvenMonths !== null
              ? `${breakEven.exactBreakEvenMonths} mo exact (${breakEven.onPremServersNeeded}× server)`
              : "Cloud cheaper than upkeep alone"}
          </p>
        </div>
      </section>

      {/* Monthly Cost Comparison Table & Chart */}
      <section className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Layers className="h-5 w-5 text-indigo-600" />
              30-Day Monthly Cost Comparison (ABES Cloud Rate Card)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compute, storage (₹2/GB-month), and transfer out (₹5/GB) itemized
              separately across all cloud and on-premise models.
            </p>
          </div>
          <span className="inline-flex items-center rounded-lg bg-slate-100 px-3 py-1 text-xs font-mono text-slate-700">
            IaaS Comparison Tier: {estimate.rateCardSummary.vmSize}
          </span>
        </div>

        <CostComparisonChart
          options={costComparison.options}
          cheapestId={costComparison.cheapestOption.id}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Deployment Option</th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  Compute / License
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">Storage</th>
                <th className="py-2.5 px-3 font-semibold text-right">Transfer</th>
                <th className="py-2.5 pl-3 font-semibold text-right">
                  Monthly Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costComparison.options.map((opt) => {
                const isCheapest = opt.id === costComparison.cheapestOption.id;
                return (
                  <tr
                    key={opt.id}
                    className={isCheapest ? "bg-emerald-50/50" : undefined}
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {opt.name}
                        </span>
                        {opt.id === "mixed_iaas" && (
                          <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                            BONUS MIX
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.notes}</p>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                      ₹{opt.computeInr.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                      ₹{opt.storageInr.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                      ₹{opt.transferInr.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 pl-3 text-right tabular-nums font-bold text-slate-900">
                      ₹{opt.totalInr.toLocaleString("en-IN")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* All 3 IaaS VM Tiers Strip */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            IaaS VM Size Sensitivity (Small vs Medium vs Large)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {costComparison.iaasAllTiers.map((tier) => (
              <div
                key={tier.vmSize}
                className={`rounded-lg border p-3 text-xs ${
                  tier.vmSize === input.vmSize
                    ? "border-indigo-400 bg-white ring-1 ring-indigo-200"
                    : "border-slate-200 bg-white/70"
                }`}
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>{tier.label}</span>
                  {tier.vmSize === input.vmSize && (
                    <span className="text-[10px] text-indigo-600 font-bold">
                      SELECTED
                    </span>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-y-1 text-slate-600">
                  <span>Peak instances:</span>
                  <span className="text-right font-mono font-semibold text-slate-800">
                    {tier.peakInstances}
                  </span>
                  <span>On-demand/mo:</span>
                  <span className="text-right font-mono font-semibold text-slate-800">
                    ₹{tier.onDemandTotalInr.toLocaleString("en-IN")}
                  </span>
                  <span>Mixed plan/mo:</span>
                  <span className="text-right font-mono font-semibold text-emerald-700">
                    ₹{tier.mixedTotalInr.toLocaleString("en-IN")}
                  </span>
                  <span>SLA breach hrs:</span>
                  <span className="text-right font-mono font-semibold text-rose-700">
                    {tier.slaBreachCount}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 24-Hour Elasticity & SLA Breach Simulator */}
      <section className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              24-Hour Elasticity &amp; Scale-Up Delay Simulator
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Target utilisation:{" "}
              <strong>
                {Math.round(systemParameters.targetUtilisation * 100)}%
              </strong>{" "}
              ({elasticity.effectiveCapacityReqPerSec} req/s per{" "}
              {elasticity.vmSize.toUpperCase()} VM) · Min instances:{" "}
              <strong>{systemParameters.minInstances}</strong> · Scale-up delay:{" "}
              <strong>{systemParameters.scaleUpDelayHours} hour</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">
              Elastic: {elasticity.dailyElasticInstanceHours} inst-hrs/day
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
              Fixed peak: {elasticity.dailyFixedPeakInstanceHours} inst-hrs/day
            </span>
          </div>
        </div>

        <ElasticityChart simulation={elasticity} />

        {breachPoints.length > 0 ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-rose-900">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              SLA Breach Hours Caused by {systemParameters.scaleUpDelayHours}-Hour
              Scale-Up Delay ({breachPoints.length} hour
              {breachPoints.length > 1 ? "s" : ""})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {breachPoints.map((pt) => (
                <div
                  key={pt.hour}
                  className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>Hour {pt.label}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        pt.isHardOverload
                          ? "bg-rose-600 text-white"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {pt.isHardOverload ? "HARD OVERLOAD" : "UTIL > 70%"}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">
                    Traffic: <strong>{pt.rps} req/s</strong> · Needed{" "}
                    <strong>{pt.neededInstances}</strong> vs Active{" "}
                    <strong className="text-rose-700">
                      {pt.activeInstances}
                    </strong>{" "}
                    (shortfall {pt.shortfallInstances})
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 flex items-center gap-2.5 text-sm text-emerald-900">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>
              No SLA breach hours! Your traffic never increases faster than the{" "}
              {systemParameters.scaleUpDelayHours}-hour instance boot window.
            </span>
          </div>
        )}
      </section>

      {/* Bonus Features Grid: Optimal Mixed Plan + Break-Even Analysis */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bonus 1: Optimal Mixed Plan */}
        <div className="print-break-inside-avoid print-shadow-none lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              Bonus Feature · Hybrid Base + Burst
            </span>
            <h3 className="mt-2 text-lg font-bold text-slate-900">
              Optimal Mixed Reserved + On-Demand Plan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatically tests 0 to {elasticity.peakNeededInstances} reserved
              base instances (720h @ 40% off) plus hourly on-demand bursts.
            </p>
          </div>

          <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-4 space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-indigo-800">
                Cheapest Mix Monthly Total
              </span>
              <span className="text-2xl font-bold tabular-nums text-indigo-950">
                ₹{costComparison.mixedPlan.totalInr.toLocaleString("en-IN")}
              </span>
            </div>
            <p className="text-xs text-indigo-900">
              Reserve{" "}
              <strong>
                {costComparison.mixedPlan.optimalReservedInstances} base{" "}
                {input.vmSize.toUpperCase()} VM(s)
              </strong>{" "}
              + auto-scale up to{" "}
              <strong>
                {costComparison.mixedPlan.maxOnDemandBurstInstances} on-demand
                VM(s)
              </strong>{" "}
              for peak hours.
            </p>
            <div className="pt-1 flex flex-wrap gap-3 text-xs font-medium">
              <span className="text-emerald-700">
                Saves ₹
                {costComparison.mixedPlan.savingsVsOnDemandInr.toLocaleString(
                  "en-IN"
                )}
                /mo vs pure On-Demand
              </span>
              <span className="text-emerald-700">
                Saves ₹
                {costComparison.mixedPlan.savingsVsReservedInr.toLocaleString(
                  "en-IN"
                )}
                /mo vs pure Reserved
              </span>
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3">Reserved Base</th>
                  <th className="py-2 px-3">Max Burst</th>
                  <th className="py-2 px-3 text-right">Monthly Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {costComparison.mixedPlan.candidates.map((cand) => {
                  const isBest =
                    cand.reservedCount ===
                    costComparison.mixedPlan.optimalReservedInstances;
                  return (
                    <tr
                      key={cand.reservedCount}
                      className={isBest ? "bg-emerald-50 font-semibold" : ""}
                    >
                      <td className="py-1.5 px-3">
                        {cand.reservedCount} inst
                        {isBest ? " (Optimal)" : ""}
                      </td>
                      <td className="py-1.5 px-3">
                        +{cand.maxOnDemandCount} on-demand
                      </td>
                      <td className="py-1.5 px-3 text-right tabular-nums">
                        ₹{cand.totalMonthlyInr.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bonus 2: On-Premise Break-Even Analysis */}
        <div className="print-break-inside-avoid print-shadow-none lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              Bonus Feature · CapEx vs OpEx
            </span>
            <h3 className="mt-2 text-lg font-bold text-slate-900">
              On-Premise vs Cloud Break-Even Chart
            </h3>
            <p className="text-xs text-slate-600 mt-1">{breakEven.summary}</p>
          </div>

          <BreakEvenChart breakEven={breakEven} />

          <div className="grid grid-cols-3 gap-3 text-xs pt-1">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <span className="text-slate-500 block">Upfront CapEx</span>
              <strong className="text-sm text-slate-900 tabular-nums">
                ₹{breakEven.onPremUpfrontCapexInr.toLocaleString("en-IN")}
              </strong>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <span className="text-slate-500 block">Monthly Upkeep</span>
              <strong className="text-sm text-slate-900 tabular-nums">
                ₹{breakEven.onPremMonthlyUpkeepInr.toLocaleString("en-IN")}/mo
              </strong>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <span className="text-slate-500 block">Best Cloud Infra</span>
              <strong className="text-sm text-indigo-700 tabular-nums">
                ₹{breakEven.comparisonCloudMonthlyInr.toLocaleString("en-IN")}/mo
              </strong>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
