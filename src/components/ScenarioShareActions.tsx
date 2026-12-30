"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, GitCompare, ArrowLeft } from "lucide-react";

interface ScenarioShareActionsProps {
  scenarioId: string;
  scenarioName: string;
}

export function ScenarioShareActions({
  scenarioId,
  scenarioName,
}: ScenarioShareActionsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1 hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Saved Scenarios
          </Link>
          <span>·</span>
          <span className="font-mono">/scenario/{scenarioId}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-900 mt-0.5">
          {scenarioName}
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" />
              Link Copied!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy Share URL
            </>
          )}
        </button>

        <Link
          href={`/compare?a=${scenarioId}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <GitCompare className="h-4 w-4" />
          Compare With Another
        </Link>
      </div>
    </div>
  );
}
