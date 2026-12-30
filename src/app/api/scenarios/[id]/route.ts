import { NextResponse } from "next/server";
import { DatabaseNotConfiguredError } from "@/lib/db";
import { deleteScenarioById, getScenarioById } from "@/lib/scenarios";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json(
      { ok: false, error: "Invalid scenario ID" },
      { status: 400 }
    );
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { ok: false, error: "Scenario not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error(`GET /api/scenarios/${id} failed:`, err);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch scenario" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Scenario not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, deletedId: id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error(`DELETE /api/scenarios/${id} failed:`, err);
    return NextResponse.json(
      { ok: false, error: "Failed to delete scenario" },
      { status: 500 }
    );
  }
}
