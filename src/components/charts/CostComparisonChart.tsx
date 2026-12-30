"use client";

import type { CostOptionBreakdown } from "@/lib/calculator";

interface CostComparisonChartProps {
  options: CostOptionBreakdown[];
  cheapestId: string;
}

export function CostComparisonChart({
  options,
  cheapestId,
}: CostComparisonChartProps) {
  const maxTotal = Math.max(...options.map((o) => o.totalInr), 1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600 inline-block" />
            Compute / Infra
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500 inline-block" />
            Storage (₹2/GB)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500 inline-block" />
            Data Transfer (₹5/GB)
          </span>
        </div>
        <span className="text-slate-400">30-day monthly spend (INR)</span>
      </div>

      <div className="space-y-3">
        {options.map((opt) => {
          const computePct = (opt.computeInr / maxTotal) * 100;
          const storagePct = (opt.storageInr / maxTotal) * 100;
          const transferPct = (opt.transferInr / maxTotal) * 100;
          const isCheapest = opt.id === cheapestId;

          return (
            <div key={opt.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-slate-800 truncate">
                    {opt.name}
                  </span>
                  {isCheapest && (
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      Lowest Cost
                    </span>
                  )}
                </div>
                <span className="font-semibold tabular-nums text-slate-900 shrink-0">
                  ₹{opt.totalInr.toLocaleString("en-IN")}
                </span>
              </div>

              <div
                className="h-6 w-full overflow-hidden rounded-lg bg-slate-100 flex ring-1 ring-inset ring-slate-200/80"
                role="img"
                aria-label={`${opt.name}: total ₹${opt.totalInr}`}
              >
                {computePct > 0 && (
                  <div
                    className="h-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${computePct}%` }}
                    title={`Compute: ₹${opt.computeInr.toLocaleString("en-IN")}`}
                  />
                )}
                {storagePct > 0 && (
                  <div
                    className="h-full bg-sky-500 transition-all duration-300"
                    style={{ width: `${storagePct}%` }}
                    title={`Storage: ₹${opt.storageInr.toLocaleString("en-IN")}`}
                  />
                )}
                {transferPct > 0 && (
                  <div
                    className="h-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${transferPct}%` }}
                    title={`Transfer: ₹${opt.transferInr.toLocaleString("en-IN")}`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
