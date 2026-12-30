import { NextResponse } from "next/server";
import { execSync } from "node:child_process";
import { HACKATHON_IDENTITY } from "@/config/cloudwise.config";

export const dynamic = "force-dynamic";

function resolveCommitSha(): string {
  const vercelSha = process.env.VERCEL_GIT_COMMIT_SHA;
  if (vercelSha) {
    return vercelSha.slice(0, 7);
  }
  const envSha = process.env.GIT_COMMIT_SHA;
  if (envSha) {
    return envSha.slice(0, 7);
  }
  try {
    const runtimeSha = execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    if (runtimeSha) {
      return runtimeSha;
    }
  } catch {
    // .git is omitted in serverless bundles; fall back to build-time SHA
  }
  return process.env.BUILD_GIT_SHA || "dev";
}

export async function GET() {
  return NextResponse.json(
    {
      roll_no: HACKATHON_IDENTITY.rollNo,
      problem: HACKATHON_IDENTITY.problem,
      commit: resolveCommitSha(),
    },
    { status: 200 }
  );
}
