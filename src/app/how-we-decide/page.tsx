import Link from "next/link";
import { BookOpen, Cpu, FileCode2, IndianRupee, Scale } from "lucide-react";
import {
  ABES_RATE_CARD,
  HACKATHON_IDENTITY,
  SYSTEM_PARAMETERS,
} from "@/config/cloudwise.config";
import { RECOMMENDATION_RULES } from "@/lib/recommendation";

export const dynamic = "force-dynamic";

export default function HowWeDecidePage() {
  const vmList = Object.values(ABES_RATE_CARD.iaasVms);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <BookOpen className="h-7 w-7 text-indigo-600" />
            How CloudWise Decides
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Every recommendation rule, cloud concept (Units 1–3), system
            parameter, and ABES Cloud rate card entry used by the advisor.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Back to Simulator
        </Link>
      </div>

      {/* System Parameters (from single config file) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileCode2 className="h-5 w-5 text-indigo-600" />
            System Parameters (Single Config File)
          </h2>
          <code className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-mono text-slate-700">
            {HACKATHON_IDENTITY.configPath}
          </code>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Target Utilisation
            </span>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}% per
              instance
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Keeps 30% headroom for burst smoothing and instance stability.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Minimum Instances
            </span>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {SYSTEM_PARAMETERS.minInstances}, at every hour
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Ensures baseline availability even during midnight idle hours.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Scale-Up Delay
            </span>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {SYSTEM_PARAMETERS.scaleUpDelayHours} hour
            </p>
            <p className="mt-1 text-xs text-slate-600">
              A newly requested instance serves traffic only from the next hour.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-4 text-xs sm:text-sm text-indigo-950 font-mono space-y-1.5">
          <p>
            <strong>Instances needed (hour h)</strong> = max(
            {SYSTEM_PARAMETERS.minInstances}, ceil(req/s[h] ÷ (capacity ×{" "}
            {SYSTEM_PARAMETERS.targetUtilisation})))
          </p>
          <p>
            <strong>SLA breach hour</strong> = any hour h where active
            instances[h] &lt; needed instances[h] due to{" "}
            {SYSTEM_PARAMETERS.scaleUpDelayHours}h scale-up lag
          </p>
          <p>
            <strong>Over-provisioning waste %</strong> = ((peak × 24 − Σ needed)
            ÷ (peak × 24)) × 100
          </p>
        </div>
      </section>

      {/* Complete Decision Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Scale className="h-5 w-5 text-indigo-600" />
          Recommendation Engine Rules (Deterministic &amp; Transparent)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">Rule</th>
                <th className="py-2.5 px-3 font-semibold">Dimension</th>
                <th className="py-2.5 px-3 font-semibold">Input Condition</th>
                <th className="py-2.5 px-3 font-semibold">Recommendation</th>
                <th className="py-2.5 pl-3 font-semibold">Cloud Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RECOMMENDATION_RULES.map((rule) => (
                <tr key={rule.id}>
                  <td className="py-3 pr-3 font-mono font-bold text-indigo-700">
                    {rule.id}
                  </td>
                  <td className="py-3 px-3 text-xs font-medium text-slate-500 whitespace-nowrap">
                    {rule.category}
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-800">
                    {rule.condition}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {rule.outcome}
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-xs text-slate-600">
                    {rule.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <IndianRupee className="h-5 w-5 text-emerald-600" />
          ABES Cloud Fictional Rate Card (30-Day / 720-Hour Billing)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Option</th>
                <th className="py-2.5 px-3 font-semibold">Price</th>
                <th className="py-2.5 pl-3 font-semibold">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vmList.map((vm) => (
                <tr key={vm.id}>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">
                    {vm.label}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums">
                    ₹{vm.pricePerHourInr} per hour
                  </td>
                  <td className="py-2.5 pl-3 tabular-nums">
                    {vm.capacityReqPerSec} req/s
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  Reserved IaaS (any size)
                </td>
                <td className="py-2.5 px-3">
                  {Math.round(ABES_RATE_CARD.reservedIaas.discountRate * 100)}%
                  off, charged for all{" "}
                  {ABES_RATE_CARD.reservedIaas.billedHoursPerMonth} hours/month
                </td>
                <td className="py-2.5 pl-3">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  {ABES_RATE_CARD.paas.label}
                </td>
                <td className="py-2.5 px-3">
                  ₹{ABES_RATE_CARD.paas.pricePerHourInr} per hour (scales 1
                  instance at a time)
                </td>
                <td className="py-2.5 pl-3">
                  {ABES_RATE_CARD.paas.capacityReqPerSec} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  {ABES_RATE_CARD.saas.label}
                </td>
                <td className="py-2.5 px-3">
                  ₹{ABES_RATE_CARD.saas.pricePerUserPerMonthInr} per user per
                  month
                </td>
                <td className="py-2.5 pl-3">
                  {ABES_RATE_CARD.saas.capacityLabel}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  {ABES_RATE_CARD.onPremise.label}
                </td>
                <td className="py-2.5 px-3">
                  ₹
                  {ABES_RATE_CARD.onPremise.oneTimeCapexInr.toLocaleString(
                    "en-IN"
                  )}{" "}
                  one-time over {ABES_RATE_CARD.onPremise.amortizationMonths}{" "}
                  months + ₹
                  {ABES_RATE_CARD.onPremise.monthlyUpkeepInr.toLocaleString(
                    "en-IN"
                  )}
                  /mo power &amp; upkeep
                </td>
                <td className="py-2.5 pl-3">
                  {ABES_RATE_CARD.onPremise.capacityReqPerSec} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  {ABES_RATE_CARD.storage.label}
                </td>
                <td className="py-2.5 px-3">
                  ₹{ABES_RATE_CARD.storage.pricePerGbMonthInr} per GB-month
                </td>
                <td className="py-2.5 pl-3">–</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  {ABES_RATE_CARD.dataTransferOut.label}
                </td>
                <td className="py-2.5 px-3">
                  ₹{ABES_RATE_CARD.dataTransferOut.pricePerGbInr} per GB
                </td>
                <td className="py-2.5 pl-3">–</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Cloud Concepts Mapping (Units 1-3) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Cpu className="h-5 w-5 text-indigo-600" />
          Syllabus Concepts Demonstrated (Units 1 to 3)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-slate-200 p-3.5">
            <strong className="text-slate-900 block mb-1">
              On-Demand &amp; Measured Service
            </strong>
            <p className="text-slate-600">
              Hourly VM metering, per-GB storage/egress billing, and zero idle
              fixed peak lock-in.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3.5">
            <strong className="text-slate-900 block mb-1">
              Rapid Elasticity &amp; SLA Lag
            </strong>
            <p className="text-slate-600">
              Visualizes over-provisioning waste vs scale-up cold-start delay
              breaches.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3.5">
            <strong className="text-slate-900 block mb-1">
              Cloud Economics (CapEx → OpEx)
            </strong>
            <p className="text-slate-600">
              36-month break-even model contrasting ₹2,40,000 upfront server
              purchase with pay-as-you-go.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3.5">
            <strong className="text-slate-900 block mb-1">
              SPI &amp; Deployment Models
            </strong>
            <p className="text-slate-600">
              Deterministic mapping across IaaS/PaaS/SaaS and
              Public/Private/Hybrid/Community.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
