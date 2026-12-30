import { describe, expect, it } from "vitest";
import {
  computeInstancesNeeded,
  simulateElasticity,
  computeBreakEvenAnalysis,
  computeOptimalMixedPlan,
} from "@/lib/calculator";
import { evaluateWorkload } from "@/lib/advisor";
import { validateWorkloadInput } from "@/lib/validation";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";

describe("CloudWise Pricing & Elasticity Engine (Page 1 Parameters)", () => {
  it("computes instances needed using 70% target utilisation and minimum 1", () => {
    // VM Small = 100 req/s -> 70% = 70 req/s
    expect(computeInstancesNeeded(0, 100)).toBe(1);
    expect(computeInstancesNeeded(70, 100)).toBe(1);
    expect(computeInstancesNeeded(71, 100)).toBe(2);
    // VM Medium = 200 req/s -> 70% = 140 req/s
    expect(computeInstancesNeeded(140, 200)).toBe(1);
    expect(computeInstancesNeeded(280, 200)).toBe(2);
    expect(computeInstancesNeeded(281, 200)).toBe(3);
  });

  it("detects SLA breach hours caused by 1-hour scale-up delay", () => {
    const curve = Array(24).fill(50);
    curve[8] = 300; // jump from 1 instance needed (<=140) to 3 instances needed (300/140=2.14->3)
    curve[9] = 300;
    const sim = simulateElasticity(curve, "medium");

    expect(sim.hourly[8].neededInstances).toBe(3);
    expect(sim.hourly[8].activeInstances).toBe(1);
    expect(sim.hourly[8].isSlaBreach).toBe(true);

    // By hour 9, the 2 instances launched at hour 8 arrive
    expect(sim.hourly[9].neededInstances).toBe(3);
    expect(sim.hourly[9].activeInstances).toBe(3);
    expect(sim.hourly[9].isSlaBreach).toBe(false);
    expect(sim.slaBreachHours).toEqual([8]);
  });

  it("calculates exact 30-day costs for all models with separate compute, storage, and transfer", () => {
    // Flat 140 req/s on VM Medium -> 1 instance * 24 hrs * 30 days = 720 hrs * ₹8 = ₹5,760 compute
    const flatCurve = Array(24).fill(140);
    const input = {
      name: "Flat Test",
      users: 100,
      trafficCurve: flatCurve,
      storageGb: 100,
      dataOutGb: 50,
      osControlNeeded: false,
      dataOnCampus: false,
      communityShared: false,
      vmSize: "medium" as const,
    };

    const result = evaluateWorkload(input);
    const byId = Object.fromEntries(
      result.costComparison.options.map((o) => [o.id, o])
    );

    // Storage = 100 * 2 = ₹200; Transfer = 50 * 5 = ₹250
    expect(byId.on_demand_iaas.computeInr).toBe(5760);
    expect(byId.on_demand_iaas.storageInr).toBe(200);
    expect(byId.on_demand_iaas.transferInr).toBe(250);
    expect(byId.on_demand_iaas.totalInr).toBe(6210);

    // Reserved IaaS = 1 * 720 * (8 * 0.6) = ₹3,456 compute + 450 = ₹3,906
    expect(byId.reserved_iaas.computeInr).toBe(3456);
    expect(byId.reserved_iaas.totalInr).toBe(3906);

    // PaaS: 140 / (150 * 0.7 = 105) -> 2 instances * 720 * 6 = ₹8,640 compute + 450 = ₹9,090
    expect(byId.paas.computeInr).toBe(8640);
    expect(byId.paas.totalInr).toBe(9090);

    // SaaS: 100 * 150 = ₹15,000
    expect(byId.saas.computeInr).toBe(15000);
    expect(byId.saas.storageInr).toBe(0);
    expect(byId.saas.transferInr).toBe(0);

    // On-Premise: 140 / 280 -> 1 server = 240000/36 + 3000 = 9666.67
    expect(byId.on_premise.computeInr).toBe(9666.67);
    expect(byId.on_premise.totalInr).toBe(9666.67);
  });

  it("finds an optimal mixed plan that beats both pure on-demand and pure reserved on spiky traffic", () => {
    // 18 hours at 100 req/s (1 medium instance), 6 hours at 700 req/s (5 medium instances)
    const curve = [
      ...Array(18).fill(100),
      ...Array(6).fill(700),
    ];
    const mixed = computeOptimalMixedPlan(curve, "medium", 0, 0);
    const pureOnDemand = mixed.candidates[0].totalMonthlyInr;
    const pureReserved = mixed.candidates[mixed.candidates.length - 1].totalMonthlyInr;

    expect(mixed.optimalReservedInstances).toBe(1);
    expect(mixed.totalInr).toBeLessThanOrEqual(pureOnDemand);
    expect(mixed.totalInr).toBeLessThanOrEqual(pureReserved);
    expect(mixed.savingsVsOnDemandInr).toBeGreaterThan(0);
    expect(mixed.savingsVsReservedInr).toBeGreaterThan(0);
  });

  it("computes break-even month accurately and handles never-break-even workloads", () => {
    const cheapCloud = {
      id: "on_demand_iaas" as const,
      name: "On-Demand IaaS",
      serviceModel: "IaaS" as const,
      computeInr: 2500,
      storageInr: 0,
      transferInr: 0,
      totalInr: 2500,
      notes: "",
    };
    const neverBreaksEven = computeBreakEvenAnalysis(Array(24).fill(50), cheapCloud);
    expect(neverBreaksEven.breakEvenMonth).toBeNull();

    const costlyCloud = { ...cheapCloud, totalInr: 15000 };
    // 240,000 / (15,000 - 3,000) = 20 months exact
    const breaksAt20 = computeBreakEvenAnalysis(Array(24).fill(200), costlyCloud);
    expect(breaksAt20.breakEvenMonth).toBe(20);
    expect(breaksAt20.exactBreakEvenMonths).toBe(20);
  });

  it("recommends Hybrid + PaaS for College ERP template and IaaS + Public for ML Sandbox", () => {
    const erp = WORKLOAD_TEMPLATES.find((t) => t.id === "college-erp")!;
    const erpRes = evaluateWorkload({ ...erp.input, communityShared: false, vmSize: "medium" });
    expect(erpRes.recommendation.deploymentModel).toBe("Hybrid");
    expect(erpRes.recommendation.serviceModel).toBe("PaaS");

    const ml = WORKLOAD_TEMPLATES.find((t) => t.id === "ml-sandbox")!;
    const mlRes = evaluateWorkload({ ...ml.input, communityShared: false, vmSize: "medium" });
    expect(mlRes.recommendation.deploymentModel).toBe("Public");
    expect(mlRes.recommendation.serviceModel).toBe("IaaS");
  });

  it("rejects invalid 24-hour curves and negative numbers cleanly", () => {
    const invalid = validateWorkloadInput({
      users: 0,
      trafficCurve: [10, 20],
      storageGb: -5,
      dataOutGb: 10,
      osControlNeeded: false,
      dataOnCampus: false,
    });
    expect(invalid.success).toBe(false);
  });
});
