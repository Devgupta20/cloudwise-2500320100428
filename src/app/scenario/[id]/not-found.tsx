import Link from "next/link";

export default function ScenarioNotFound() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">Scenario Not Found</h1>
      <p className="text-sm text-slate-600">
        No saved scenario exists for that URL ID, or it may have been deleted.
      </p>
      <div className="pt-2 flex justify-center gap-3">
        <Link
          href="/scenarios"
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Browse Saved Scenarios
        </Link>
        <Link
          href="/"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          Create New Estimate
        </Link>
      </div>
    </div>
  );
}
