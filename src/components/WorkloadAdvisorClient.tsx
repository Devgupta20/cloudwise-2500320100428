"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Play,
  Sparkles,
  Wand2,
  AlertCircle,
} from "lucide-react";
import type { IaaSVmSize } from "@/config/cloudwise.config";
import type { EstimateResult } from "@/lib/advisor";
import {
  WORKLOAD_TEMPLATES,
  formatHourLabel,
  type WorkloadInput,
} from "@/lib/templates";
import { EstimateReportView } from "@/components/EstimateReportView";

interface WorkloadAdvisorClientProps {
  initialEstimate: EstimateResult;
}

export function WorkloadAdvisorClient({
  initialEstimate,
}: WorkloadAdvisorClientProps) {
  const defaultInput = initialEstimate.input;

  const [name, setName] = useState(defaultInput.name);
  const [users, setUsers] = useState(String(defaultInput.users));
  const [storageGb, setStorageGb] = useState(String(defaultInput.storageGb));
  const [dataOutGb, setDataOutGb] = useState(String(defaultInput.dataOutGb));
  const [vmSize, setVmSize] = useState<IaaSVmSize>(defaultInput.vmSize);
  const [osControlNeeded, setOsControlNeeded] = useState(
    defaultInput.osControlNeeded
  );
  const [dataOnCampus, setDataOnCampus] = useState(defaultInput.dataOnCampus);
  const [communityShared, setCommunityShared] = useState(
    defaultInput.communityShared
  );
  const [curveStrings, setCurveStrings] = useState<string[]>(
    defaultInput.trafficCurve.map(String)
  );
  const [bulkCurveInput, setBulkCurveInput] = useState(
    defaultInput.trafficCurve.join(", ")
  );

  // Plain-English AI prompt state
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Evaluation & Save state
  const [estimate, setEstimate] = useState<EstimateResult>(initialEstimate);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedShareUrl, setSavedShareUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const applyInputState = (input: Required<WorkloadInput>) => {
    setName(input.name);
    setUsers(String(input.users));
    setStorageGb(String(input.storageGb));
    setDataOutGb(String(input.dataOutGb));
    setVmSize(input.vmSize);
    setOsControlNeeded(input.osControlNeeded);
    setDataOnCampus(input.dataOnCampus);
    setCommunityShared(input.communityShared);
    setCurveStrings(input.trafficCurve.map(String));
    setBulkCurveInput(input.trafficCurve.join(", "));
  };

  const buildPayloadFromForm = (): Record<string, unknown> | null => {
    const parsedCurve = curveStrings.map((val) =>
      val.trim() === "" ? NaN : Number(val)
    );
    if (parsedCurve.length !== 24 || parsedCurve.some((n) => !Number.isFinite(n))) {
      setFormError(
        "All 24 hourly traffic values (00:00–23:00) must be valid non-negative numbers."
      );
      return null;
    }

    return {
      name: name.trim() || "Untitled Workload",
      users: Number(users),
      trafficCurve: parsedCurve,
      storageGb: Number(storageGb),
      dataOutGb: Number(dataOutGb),
      osControlNeeded,
      dataOnCampus,
      communityShared,
      vmSize,
    };
  };

  const runEstimateApi = async (payload: Record<string, unknown>) => {
    setFormError(null);
    setIsEvaluating(true);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFormError(data.error || "Invalid workload parameters.");
        return;
      }
      setEstimate(data as EstimateResult);
      setSavedShareUrl(null);
    } catch {
      setFormError("Network error while calling POST /api/estimate.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleAnalyzeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = buildPayloadFromForm();
    if (!payload) return;
    await runEstimateApi(payload);
  };

  const handleSelectTemplate = async (templateId: string) => {
    const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const normalized: Required<WorkloadInput> = {
      name: tpl.input.name || tpl.title,
      users: tpl.input.users,
      trafficCurve: tpl.input.trafficCurve,
      storageGb: tpl.input.storageGb,
      dataOutGb: tpl.input.dataOutGb,
      osControlNeeded: tpl.input.osControlNeeded,
      dataOnCampus: tpl.input.dataOnCampus,
      communityShared: tpl.input.communityShared ?? false,
      vmSize: tpl.input.vmSize ?? "medium",
    };
    applyInputState(normalized);
    await runEstimateApi(normalized as unknown as Record<string, unknown>);
  };

  const handleHourChange = (hourIdx: number, nextValue: string) => {
    const next = [...curveStrings];
    next[hourIdx] = nextValue;
    setCurveStrings(next);
    setBulkCurveInput(next.join(", "));
  };

  const handleApplyBulkCurve = () => {
    const parts = bulkCurveInput
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length !== 24 || parts.some((p) => !Number.isFinite(Number(p)) || Number(p) < 0)) {
      setFormError(
        `Expected exactly 24 non-negative numbers separated by commas or spaces (got ${parts.length}).`
      );
      return;
    }
    setFormError(null);
    setCurveStrings(parts);
  };

  const handleSaveScenario = async () => {
    const payload = buildPayloadFromForm();
    if (!payload) return;
    setFormError(null);
    setIsSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFormError(data.error || "Could not save scenario.");
        return;
      }
      setEstimate(data.scenario.estimate as EstimateResult);
      setSavedShareUrl(data.scenario.shareUrl as string);
    } catch {
      setFormError("Network error while saving scenario.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePlainEnglishFill = async () => {
    if (aiPrompt.trim().length < 8) {
      setFormError("Describe your startup workload in at least 8 characters.");
      return;
    }
    setFormError(null);
    setAiStatus(null);
    setAiLoading(true);
    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFormError(data.error || "Could not parse workload description.");
        return;
      }
      const parsedInput = data.input as Required<WorkloadInput>;
      applyInputState(parsedInput);
      setAiStatus(
        data.source === "huggingface"
          ? `Auto-filled via Hugging Face (${data.model})`
          : "Auto-filled via built-in workload NLP parser (set HF_TOKEN for Hugging Face LLM)"
      );
      await runEstimateApi(parsedInput as unknown as Record<string, unknown>);
    } catch {
      setFormError("Failed to parse workload description.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!savedShareUrl) return;
    const fullUrl = `${window.location.origin}${savedShareUrl}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const numericCurve = curveStrings.map((v) => Math.max(0, Number(v) || 0));
  const liveMaxRps = Math.max(...numericCurve, 1);

  return (
    <div className="space-y-8">
      {/* Page Hero + Quick Templates + Optional AI Bonus */}
      <section className="no-print space-y-5">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              CloudWise Service &amp; Cost Advisor
            </h1>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Model your startup workload, compare 30-day ABES Cloud pricing across
              IaaS, PaaS, SaaS, and On-Premise, and simulate 24-hour elastic
              scaling with 1-hour scale-up delay.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {WORKLOAD_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl.id)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-slate-900">
                  {tpl.title}
                </div>
                <div className="text-[11px] text-indigo-600 font-medium">
                  {tpl.badge}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Optional AI Bonus Bar */}
        <div className="rounded-2xl border border-indigo-200/80 bg-white p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 shrink-0">
              <Wand2 className="h-4 w-4" />
              <span>AI Quick-Fill (Optional Bonus)</span>
            </div>
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='Try: "Campus food delivery app for 900 students, peak 450 req/s at lunch and dinner, 150 GB storage, 300 GB transfer"'
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="button"
              onClick={handlePlainEnglishFill}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              {aiLoading ? "Parsing..." : "Auto-Fill Form"}
            </button>
          </div>
          {aiStatus && (
            <p className="mt-2 text-xs text-emerald-700 font-medium">{aiStatus}</p>
          )}
        </div>
      </section>

      {/* Workload Form */}
      <form
        onSubmit={handleAnalyzeSubmit}
        className="no-print rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Workload / Scenario Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              placeholder="e.g. ABES Incubation Portal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Active Users (SaaS seats)
            </label>
            <input
              type="number"
              min={1}
              step={1}
              value={users}
              onChange={(e) => setUsers(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Storage (GB / month)
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={storageGb}
              onChange={(e) => setStorageGb(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Data Transfer Out (GB / mo)
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={dataOutGb}
              onChange={(e) => setDataOutGb(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Governance Checkboxes + IaaS VM Size */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-center pt-1">
          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={osControlNeeded}
              onChange={(e) => setOsControlNeeded(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs">
              <strong className="block text-slate-900">
                OS-level control needed
              </strong>
              <span className="text-slate-500">
                Root SSH, custom kernel, Docker host
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={dataOnCampus}
              onChange={(e) => setDataOnCampus(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs">
              <strong className="block text-slate-900">
                Data must stay on campus
              </strong>
              <span className="text-slate-500">
                Drives Private or Hybrid deployment
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={communityShared}
              onChange={(e) => setCommunityShared(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs">
              <strong className="block text-slate-900">
                Partner college consortium
              </strong>
              <span className="text-slate-500">
                Shared governance (Community cloud)
              </span>
            </span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              IaaS Benchmark VM Tier
            </label>
            <select
              value={vmSize}
              onChange={(e) => setVmSize(e.target.value as IaaSVmSize)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="small">Small · 100 req/s · ₹4/hr</option>
              <option value="medium">Medium · 200 req/s · ₹8/hr</option>
              <option value="large">Large · 400 req/s · ₹16/hr</option>
            </select>
          </div>
        </div>

        {/* 24-Hour Traffic Curve Editor */}
        <div className="space-y-3 border-t border-slate-100 pt-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                24-Hour Traffic Curve (Requests per Second, 00:00 – 23:00)
              </h2>
              <p className="text-xs text-slate-500">
                Peak: <strong>{Math.max(...numericCurve)} req/s</strong> ·
                Average:{" "}
                <strong>
                  {Math.round(
                    numericCurve.reduce((a, b) => a + b, 0) / 24
                  )}{" "}
                  req/s
                </strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={bulkCurveInput}
                onChange={(e) => setBulkCurveInput(e.target.value)}
                aria-label="Comma-separated 24 hourly req/s values"
                className="w-64 sm:w-80 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-700"
              />
              <button
                type="button"
                onClick={handleApplyBulkCurve}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Apply 24 CSV
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-2">
            {curveStrings.map((val, idx) => {
              const num = Math.max(0, Number(val) || 0);
              const pct = Math.max(6, Math.round((num / liveMaxRps) * 100));
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-1.5 flex flex-col items-center gap-1"
                >
                  <div className="w-full h-8 flex items-end justify-center px-1">
                    <div
                      className="w-full rounded-t bg-indigo-500/80 transition-all"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={val}
                    aria-label={`Requests per second at ${formatHourLabel(idx)}`}
                    onChange={(e) => handleHourChange(idx, e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-center text-xs font-mono tabular-nums focus:border-indigo-500 focus:outline-none"
                  />
                  <span className="text-[10px] font-mono text-slate-500">
                    {String(idx).padStart(2, "0")}h
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Errors & Actions */}
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-800"
          >
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {savedShareUrl && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-900">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                Saved to cloud database! Shareable URL:{" "}
                <Link
                  href={savedShareUrl}
                  className="font-mono font-semibold underline hover:text-emerald-700"
                >
                  {savedShareUrl}
                </Link>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareUrl}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedLink ? "Copied!" : "Copy Link"}
              </button>
              <Link
                href={savedShareUrl}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800"
              >
                Open
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500">
            Evaluates via <code className="font-mono">POST /api/estimate</code> ·
            Persists via <code className="font-mono">POST /api/scenarios</code>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSaveScenario}
              disabled={isSaving || isEvaluating}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <BookmarkPlus className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save & Get Shareable URL"}
            </button>
            <button
              type="submit"
              disabled={isEvaluating}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4" />
              {isEvaluating ? "Calculating..." : "Analyze Workload"}
            </button>
          </div>
        </div>
      </form>

      {/* Full Live Evaluation Report */}
      <EstimateReportView estimate={estimate} />
    </div>
  );
}
