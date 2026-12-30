"use client";

import type { BreakEvenAnalysis } from "@/lib/calculator";

interface BreakEvenChartProps {
  breakEven: BreakEvenAnalysis;
}

export function BreakEvenChart({ breakEven }: BreakEvenChartProps) {
  const width = 720;
  const height = 250;
  const padLeft = 64;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = breakEven.points;
  const maxMonth = points[points.length - 1]?.month ?? 48;
  const maxCost = Math.max(
    ...points.map((p) => Math.max(p.onPremCumulativeInr, p.cloudCumulativeInr)),
    1
  );

  const xScale = (month: number) => padLeft + (month / maxMonth) * plotW;
  const yScale = (cost: number) => padTop + plotH - (cost / maxCost) * plotH;

  const onPremLine = [
    `${xScale(0)},${yScale(breakEven.onPremUpfrontCapexInr)}`,
    ...points.map(
      (p) => `${xScale(p.month)},${yScale(p.onPremCumulativeInr)}`
    ),
  ].join(" ");

  const cloudLine = [
    `${xScale(0)},${yScale(0)}`,
    ...points.map((p) => `${xScale(p.month)},${yScale(p.cloudCumulativeInr)}`),
  ].join(" ");

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxCost * f));
  const xTicks = [0, 6, 12, 18, 24, 30, 36, 42, 48];

  const breakEvenWithinChart =
    breakEven.breakEvenMonth !== null && breakEven.breakEvenMonth <= maxMonth
      ? points.find((p) => p.month === breakEven.breakEvenMonth) ?? null
      : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-rose-600 inline-block" />
            On-Premise Cumulative Cash Outflow
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-indigo-600 inline-block" />
            {breakEven.comparisonCloudOptionName} Cumulative
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-400 inline-block" />
            36-month hardware cycle
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[520px] h-auto select-none"
          role="img"
          aria-label="On-premise vs cloud cumulative break-even chart"
        >
          {yTicks.map((val, idx) => {
            const y = yScale(val);
            return (
              <g key={`be-y-${idx}`}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                >
                  ₹{val >= 100000 ? `${(val / 100000).toFixed(1)}L` : `${Math.round(val / 1000)}k`}
                </text>
              </g>
            );
          })}

          {xTicks.map((m) => {
            const x = xScale(m);
            return (
              <text
                key={`be-x-${m}`}
                x={x}
                y={height - 10}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
              >
                M{m}
              </text>
            );
          })}

          {/* 36-month hardware amortization reference line */}
          <line
            x1={xScale(36)}
            y1={padTop}
            x2={xScale(36)}
            y2={padTop + plotH}
            stroke="#94a3b8"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          <polyline
            fill="none"
            stroke="#e11d48"
            strokeWidth="2.5"
            points={onPremLine}
          />
          <polyline
            fill="none"
            stroke="#4f46e5"
            strokeWidth="2.5"
            points={cloudLine}
          />

          {breakEvenWithinChart && (
            <g>
              <line
                x1={xScale(breakEvenWithinChart.month)}
                y1={padTop}
                x2={xScale(breakEvenWithinChart.month)}
                y2={padTop + plotH}
                stroke="#059669"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle
                cx={xScale(breakEvenWithinChart.month)}
                cy={yScale(breakEvenWithinChart.onPremCumulativeInr)}
                r="5.5"
                fill="#059669"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <rect
                x={Math.min(
                  width - 135,
                  xScale(breakEvenWithinChart.month) + 8
                )}
                y={Math.max(
                  padTop + 4,
                  yScale(breakEvenWithinChart.onPremCumulativeInr) - 24
                )}
                width="124"
                height="22"
                rx="4"
                fill="#065f46"
              />
              <text
                x={Math.min(
                  width - 135,
                  xScale(breakEvenWithinChart.month) + 8
                ) + 62}
                y={Math.max(
                  padTop + 4,
                  yScale(breakEvenWithinChart.onPremCumulativeInr) - 24
                ) + 14}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="#ffffff"
              >
                Break-even: Month {breakEvenWithinChart.month}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
