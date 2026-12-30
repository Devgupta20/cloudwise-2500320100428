import type { NextConfig } from "next";
import { execSync } from "node:child_process";

function resolveBuildGitSha(): string {
  const platformSha =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.GIT_COMMIT_SHA;
  if (platformSha) {
    return platformSha.slice(0, 7);
  }
  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "dev";
  }
}

const nextConfig: NextConfig = {
  env: {
    BUILD_GIT_SHA: resolveBuildGitSha(),
  },
};

export default nextConfig;
