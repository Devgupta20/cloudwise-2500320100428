import { NextResponse } from "next/server";
import { validateWorkloadInput } from "@/lib/validation";
import type { WorkloadInput } from "@/lib/templates";

function parsePromptHeuristic(prompt: string): Required<WorkloadInput> {
  const text = prompt.toLowerCase();

  // Extract users
  const userMatch = text.match(/(\d[\d,]*)\s*(?:users|students|customers|staff|members|seats)/i);
  const users = userMatch
    ? Math.max(1, Math.min(1000000, Number(userMatch[1].replace(/,/g, ""))))
    : 400;

  // Extract storage GB
  const storageMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:gb|gigabytes?)\s*(?:of\s*)?(?:storage|disk|db|database|files)/i);
  const storageGb = storageMatch ? Number(storageMatch[1]) : 150;

  // Extract data-out GB
  const transferMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:gb|gigabytes?)\s*(?:of\s*)?(?:transfer|egress|bandwidth|data[- ]?out|traffic)/i);
  const dataOutGb = transferMatch ? Number(transferMatch[1]) : 200;

  // Extract peak req/s if mentioned
  const rpsMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:req\/s|rps|requests?\s*per\s*sec(?:ond)?)/i);
  const peakRps = rpsMatch ? Math.max(10, Number(rpsMatch[1])) : 320;

  const dataOnCampus =
    /(on[- ]?campus|campus only|private|local|college network|stay on|abes server|intranet|residency)/i.test(
      text
    );
  const osControlNeeded =
    /(os[- ]?level|root|kernel|docker|custom linux|vm control|gpu driver|systemd|ssh)/i.test(
      text
    );
  const communityShared =
    /(consortium|partner colleges|multiple universities|shared across colleges|community cloud)/i.test(
      text
    );

  // Build realistic 24-hour curve shaped by keywords
  let shape: number[];
  if (/(food|delivery|lunch|dinner|restaurant|canteen)/i.test(text)) {
    const weights = [
      0.04, 0.02, 0.02, 0.02, 0.02, 0.03, 0.06, 0.12, 0.18, 0.22, 0.35, 0.78,
      0.92, 0.65, 0.3, 0.2, 0.22, 0.38, 0.7, 1.0, 0.94, 0.68, 0.34, 0.12,
    ];
    shape = weights.map((w) => Math.max(2, Math.round(peakRps * w)));
  } else if (/(steady|24\/7|constant|flat|iot|background|always on)/i.test(text)) {
    const weights = [
      0.78, 0.76, 0.75, 0.75, 0.76, 0.8, 0.85, 0.9, 0.94, 0.98, 1.0, 0.98,
      0.95, 0.96, 0.98, 1.0, 0.97, 0.92, 0.88, 0.86, 0.84, 0.82, 0.8, 0.79,
    ];
    shape = weights.map((w) => Math.max(5, Math.round(peakRps * w)));
  } else if (/(exam|result|admission|registration|spike|flash)/i.test(text)) {
    const weights = [
      0.03, 0.03, 0.03, 0.03, 0.04, 0.06, 0.12, 0.32, 0.72, 1.0, 0.92, 0.75,
      0.56, 0.44, 0.35, 0.28, 0.2, 0.16, 0.13, 0.1, 0.08, 0.06, 0.04, 0.03,
    ];
    shape = weights.map((w) => Math.max(2, Math.round(peakRps * w)));
  } else {
    // Default business/college daytime curve
    const weights = [
      0.04, 0.03, 0.03, 0.03, 0.04, 0.08, 0.16, 0.4, 0.82, 1.0, 0.94, 0.82,
      0.72, 0.88, 0.8, 0.65, 0.42, 0.26, 0.18, 0.15, 0.12, 0.08, 0.05, 0.04,
    ];
    shape = weights.map((w) => Math.max(2, Math.round(peakRps * w)));
  }

  const vmSize = peakRps > 450 ? "large" : peakRps < 150 ? "small" : "medium";
  const titleWords = prompt
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .slice(0, 6)
    .join(" ");

  return {
    name: titleWords ? `${titleWords}...` : "Parsed Startup Workload",
    users,
    trafficCurve: shape,
    storageGb,
    dataOutGb,
    osControlNeeded,
    dataOnCampus,
    communityShared,
    vmSize,
  };
}

export async function POST(request: Request) {
  let body: { prompt?: unknown };
  try {
    body = (await request.json()) as { prompt?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (prompt.length < 8 || prompt.length > 1200) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please enter a workload description between 8 and 1,200 characters.",
      },
      { status: 400 }
    );
  }

  const hfToken = process.env.HF_TOKEN?.trim();
  if (hfToken) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const hfRes = await fetch(
        "https://router.huggingface.co/v1/chat/completions",
        {
          method: "POST",
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${hfToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "Qwen/Qwen2.5-7B-Instruct",
            temperature: 0.1,
            messages: [
              {
                role: "system",
                content:
                  'Extract a JSON object with exact keys: name (string), users (integer>=1), trafficCurve (array of exactly 24 non-negative numbers representing hourly req/s from 00:00 to 23:00), storageGb (number>=0), dataOutGb (number>=0), osControlNeeded (boolean), dataOnCampus (boolean), communityShared (boolean), vmSize ("small"|"medium"|"large"). Output ONLY raw valid JSON without markdown.',
              },
              { role: "user", content: prompt },
            ],
          }),
        }
      );
      clearTimeout(timeout);

      if (hfRes.ok) {
        const data = (await hfRes.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const rawText = data.choices?.[0]?.message?.content?.trim() ?? "";
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const candidate = JSON.parse(jsonMatch[0]);
          const validated = validateWorkloadInput(candidate);
          if (validated.success) {
            return NextResponse.json(
              {
                ok: true,
                source: "huggingface",
                model: "Qwen/Qwen2.5-7B-Instruct",
                input: validated.data,
              },
              { status: 200 }
            );
          }
        }
      }
    } catch {
      // Fall back gracefully to built-in deterministic parser
    }
  }

  const parsed = parsePromptHeuristic(prompt);
  return NextResponse.json(
    {
      ok: true,
      source: "heuristic",
      input: parsed,
    },
    { status: 200 }
  );
}
