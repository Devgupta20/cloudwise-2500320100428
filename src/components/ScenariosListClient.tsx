"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  GitCompare,
  Trash2,
  FolderKanban,
  Plus,
} from "lucide-react";
import type { ScenarioSummary } from "@/lib/scenarios";

interface ScenariosListClientProps {
  initialScenarios: ScenarioSummary[];
  dbConfigured: boolean;
  dbError?: string;
}

export function ScenariosListClient({
  initialScenarios,
  dbConfigured,
  dbError,
}: ScenariosListClientProps) {
  const router = useRouter();
  const [scenarios, setScenarios] =
    useState<ScenarioSummary[]>(initialScenarios);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 2) {
        return [prev[1], id];
      }
      return [...prev, id];
    });
  };

  const handleCompareSelected = () => {
    if (selectedIds.length === 2) {
      router.push(`/compare?a=${selectedIds[0]}&b=${selectedIds[1]}`);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (res.ok) {
        setScenarios((prev) => prev.filter((s) => s.id !== id));
        setSelectedIds((prev) => prev.filter((s) => s !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <FolderKanban className="h-7 w-7 text-indigo-600" />
            Saved Cloud Scenarios
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Persisted in cloud PostgreSQL. Each scenario has a shareable{" "}
            <code className="font-mono text-xs">/scenario/{"{id}"}</code> URL
            and can be compared side by side.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {selectedIds.length === 2 && (
            <button
              type="button"
              onClick={handleCompareSelected}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              <GitCompare className="h-4 w-4" />
              Compare Selected (2)
            </button>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Scenario
          </Link>
        </div>
      </div>

      {!dbConfigured || dbError ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900 space-y-2">
          <p className="font-semibold">Cloud Database Connection Required</p>
          <p className="text-xs text-amber-800">
            {dbError ||
              "Set DATABASE_URL to a free Neon or Supabase Postgres connection string in your environment variables to save and list scenarios."}
          </p>
        </div>
      ) : scenarios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            No scenarios saved yet in Postgres.
          </p>
          <p className="text-xs text-slate-500">
            Run an evaluation on the Advisor page and click{" "}
            <strong>Save &amp; Get Shareable URL</strong>.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Go to Advisor
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs text-slate-600">
            <span>
              Select any <strong>2 scenarios</strong> to compare them side by
              side ({selectedIds.length}/2 selected).
            </span>
            <span>{scenarios.length} saved</span>
          </div>
          <div className="divide-y divide-slate-100">
            {scenarios.map((s) => {
              const checked = selectedIds.includes(s.id);
              return (
                <div
                  key={s.id}
                  className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                    checked ? "bg-indigo-50/40" : "hover:bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(s.id)}
                      aria-label={`Select ${s.name} for comparison`}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={s.shareUrl}
                          className="text-sm font-bold text-slate-900 hover:text-indigo-600"
                        >
                          {s.name}
                        </Link>
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {s.recommendedServiceModel} ·{" "}
                          {s.recommendedDeploymentModel}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {s.id}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {s.users.toLocaleString("en-IN")} users · {s.storageGb} GB
                        storage · {s.dataOutGb} GB out · Cheapest:{" "}
                        <strong className="text-slate-700">
                          {s.cheapestOptionName} (₹
                          {s.cheapestMonthlyInr.toLocaleString("en-IN")}/mo)
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Link
                      href={s.shareUrl}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      disabled={deletingId === s.id}
                      aria-label={`Delete ${s.name}`}
                      className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
