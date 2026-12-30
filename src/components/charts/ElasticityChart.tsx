"use client";

import { useState } from "react";
import type { ElasticitySimulationResult } from "@/lib/calculator";

interface ElasticityChartProps {
  simulation: ElasticitySimulationResult;
}

export function ElasticityChart({ simulation }: ElasticityChartProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const width = 760;
  const height = 270;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 24;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxInstances = Math.max(
    simulation.peakNeededInstances,
    ...simulation.hourly.map((h) => h.activeInstances),
    2
  );

  const xStep = plotW / 24;
  const yScale = (instances: number) =>
    padTop + plotH - (instances / maxInstances) * plotH;

  const activeLinePoints = simulation.hourly
    .map((pt, i) => {
      const x = padLeft + i * xStep + xStep / 2;
      const y = yScale(pt.activeInstances);
      return `${x},${y}`;
    })
    .join(" ");

  const peakY = yScale(simulation.peakNeededInstances);
  const yTickCount = Math.min(maxInstances, 5);
  const yTicks = Array.from({ length: yTickCount + 1 }, (_, i) =>
    Math.round((maxInstances / yTickCount) * i)
  );

  const inspected =
    hoveredHour !== null ? simulation.hourly[hoveredHour] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/80 inline-block" />
            Needed instances (70% target)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-indigo-600 inline-block" />
            Active instances (1h scale-up delay)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-500 inline-block" />
            Fixed peak provisioning ({simulation.peakNeededInstances})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block" />
            SLA breach hour
          </span>
        </div>
        {inspected && (
          <div className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] text-white font-mono">
            {inspected.label}: {inspected.rps} req/s · Needed{" "}
            {inspected.neededInstances} · Active {inspected.activeInstances}
            {inspected.isSlaBreach ? " · SLA BREACH" : " · OK"}
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[540px] h-auto select-none"
          role="img"
          aria-label="24-hour elasticity and SLA breach simulation chart"
        >
          {/* Horizontal grid lines */}
          {yTicks.map((val, idx) => {
            const y = yScale(val);
            return (
              <g key={`ytick-${idx}-${val}`}>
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
                  fontSize="11"
                  fill="#64748b"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Fixed Peak Provisioning Area (over-provisioning waste shading) */}
          <rect
            x={padLeft}
            y={peakY}
            width={plotW}
            height={padTop + plotH - peakY}
            fill="#f1f5f9"
            opacity="0.7"
          />

          {/* Hourly bars: Needed instances vs SLA breach highlight */}
          {simulation.hourly.map((pt, i) => {
            const barW = Math.max(8, xStep - 6);
            const barX = padLeft + i * xStep + (xStep - barW) / 2;
            const barY = yScale(pt.neededInstances);
            const barH = padTop + plotH - barY;
            const isHovered = hoveredHour === i;

            return (
              <g
                key={pt.hour}
                onMouseEnter={() => setHoveredHour(i)}
                onMouseLeave={() => setHoveredHour(null)}
                className="cursor-pointer"
              >
                {/* Hover highlight column */}
                {isHovered && (
                  <rect
                    x={padLeft + i * xStep}
                    y={padTop}
                    width={xStep}
                    height={plotH}
                    fill="#6366f1"
                    opacity="0.08"
                  />
                )}

                {/* SLA breach column tint */}
                {pt.isSlaBreach && (
                  <rect
                    x={padLeft + i * xStep + 1}
                    y={padTop}
                    width={xStep - 2}
                    height={plotH}
                    fill="#fef2f2"
                    opacity="0.9"
                  />
                )}

                {/* Needed instances bar */}
                <rect
                  x={barX}
                  y={barY}
                  width={barW}
                  height={barH}
                  rx="3"
                  fill={pt.isSlaBreach ? "#fb7185" : "#10b981"}
                  opacity={pt.isSlaBreach ? 0.85 : 0.78}
                />

                {/* Hour label every 2 hours */}
                {i % 2 === 0 && (
                  <text
                    x={padLeft + i * xStep + xStep / 2}
                    y={height - 14}
                    textAnchor="middle"
                    fontSize="10"
                    fill={pt.isSlaBreach ? "#be123c" : "#64748b"}
                    fontWeight={pt.isSlaBreach ? "700" : "400"}
                  >
                    {String(i).padStart(2, "0")}
                  </text>
                )}
              </g>
            );
          })}

          {/* Fixed Peak horizontal dashed line */}
          <line
            x1={padLeft}
            y1={peakY}
            x2={width - padRight}
            y2={peakY}
            stroke="#475569"
            strokeWidth="2"
            strokeDasharray="6 4"
          />

          {/* Active instances line (with 1-hour scale-up delay) */}
          <polyline
            fill="none"
            stroke="#4338ca"
            strokeWidth="2.5"
            strokeLinejoin="round"
            points={activeLinePoints}
          />

          {/* Data nodes and breach markers */}
          {simulation.hourly.map((pt, i) => {
            const cx = padLeft + i * xStep + xStep / 2;
            const cy = yScale(pt.activeInstances);
            return (
              <g key={`node-${pt.hour}`} pointerEvents="none">
                <circle
                  cx={cx}
                  cy={cy}
                  r={pt.isSlaBreach ? 4.5 : 3}
                  fill={pt.isSlaBreach ? "#e11d48" : "#4338ca"}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}

          {/* Axis labels */}
          <text
            x={padLeft + plotW / 2}
            y={height - 2}
            textAnchor="middle"
            fontSize="10"
            fill="#94a3b8"
          >
            Hour of Day (00:00 – 23:00)
          </text>
        </svg>
      </div>
    </div>
  );
}
