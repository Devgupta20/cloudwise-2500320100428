import { describe, expect, it } from "vitest";
import { GET as healthGet } from "@/app/health/route";
import { POST as estimatePost } from "@/app/api/estimate/route";
import { POST as parseWorkloadPost } from "@/app/api/parse-workload/route";

describe("HTTP Route Handlers", () => {
  it("GET /health returns roll_no, problem 2, and commit", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toHaveProperty("roll_no", "2500320100428");
    expect(json).toHaveProperty("problem", 2);
    expect(typeof json.commit).toBe("string");
    expect(json.commit.length).toBeGreaterThan(0);
  });

  it("POST /api/estimate returns full breakdown for valid workload", async () => {
    const req = new Request("http://localhost:3000/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "API Test Startup",
        users: 500,
        trafficCurve: Array(24).fill(150),
        storageGb: 100,
        dataOutGb: 50,
        osControlNeeded: false,
        dataOnCampus: false,
      }),
    });

    const res = await estimatePost(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.recommendation.serviceModel).toBe("PaaS");
    expect(json.recommendation.deploymentModel).toBe("Public");
    expect(json.costComparison.options).toHaveLength(6);
  });

  it("POST /api/estimate returns 400 on invalid trafficCurve length", async () => {
    const req = new Request("http://localhost:3000/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        users: 100,
        trafficCurve: [10, 20, 30],
        storageGb: 10,
        dataOutGb: 10,
        osControlNeeded: false,
        dataOnCampus: false,
      }),
    });

    const res = await estimatePost(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.error).toContain("24");
  });

  it("POST /api/parse-workload parses plain English into 24-hour workload JSON", async () => {
    const req = new Request("http://localhost:3000/api/parse-workload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt:
          "College food delivery startup for 600 students with 300 req/s lunch peak, 80 GB storage and 200 GB transfer",
      }),
    });

    const res = await parseWorkloadPost(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.input.users).toBe(600);
    expect(json.input.trafficCurve).toHaveLength(24);
  });
});
