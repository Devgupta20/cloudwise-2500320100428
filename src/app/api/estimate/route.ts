import { NextResponse } from "next/server";
import { validateWorkloadInput } from "@/lib/validation";
import { evaluateWorkload } from "@/lib/advisor";

export async function GET() {
  return NextResponse.json(
    {
      endpoint: "POST /api/estimate",
      description:
        "Evaluates a 24-hour workload against ABES Cloud rate card and system parameters.",
      exampleRequest: {
        name: "ABES College ERP Portal",
        users: 1200,
        trafficCurve: [
          5, 4, 4, 4, 5, 12, 35, 110, 260, 310, 290, 250,
          220, 270, 240, 190, 120, 75, 50, 45, 35, 22, 12, 8,
        ],
        storageGb: 250,
        dataOutGb: 180,
        osControlNeeded: false,
        dataOnCampus: true,
        communityShared: false,
        vmSize: "medium",
      },
    },
    { status: 200 }
  );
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
      {
        ok: false,
        error: parsed.error,
        issues: parsed.issues,
      },
      { status: 400 }
    );
  }

  const result = evaluateWorkload(parsed.data);
  return NextResponse.json({ ok: true, ...result }, { status: 200 });
}
