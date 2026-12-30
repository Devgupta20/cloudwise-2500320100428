import { NextResponse } from "next/server";
import { validateWorkloadInput } from "@/lib/validation";
import { DatabaseNotConfiguredError } from "@/lib/db";
import { listScenarios, saveScenario } from "@/lib/scenarios";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scenarios = await listScenarios(50);
    return NextResponse.json({ ok: true, scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error("GET /api/scenarios failed:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to load saved scenarios from cloud database" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const parsed = validateWorkloadInput(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error, issues: parsed.issues },
      { status: 400 }
    );
  }

  try {
    const saved = await saveScenario(parsed.data);
    return NextResponse.json({ ok: true, scenario: saved }, { status: 201 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error("POST /api/scenarios failed:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to save scenario to cloud database" },
      { status: 500 }
    );
  }
}
