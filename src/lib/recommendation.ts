import type { WorkloadInput } from "@/lib/templates";
import {
  round2,
  type CostOptionBreakdown,
  type ElasticitySimulationResult,
} from "@/lib/calculator";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface DecisionRuleDefinition {
  id: string;
  category: "Deployment Model" | "Service Model";
  condition: string;
  outcome: string;
  rationale: string;
}

export const RECOMMENDATION_RULES: DecisionRuleDefinition[] = [
  {
    id: "D1",
    category: "Deployment Model",
    condition: "Data must stay on campus = Yes AND traffic peak-to-average ratio >= 2.0x",
    outcome: "Hybrid Cloud",
    rationale:
      "Sensitive campus data and baseline workload stay on an on-campus private node while bursty peak traffic overflows elastically to the public cloud.",
  },
  {
    id: "D2",
    category: "Deployment Model",
    condition: "Data must stay on campus = Yes AND traffic peak-to-average ratio < 2.0x",
    outcome: "Private Cloud",
    rationale:
      "All data remains within campus boundaries and steady traffic does not require public-cloud burst elasticity.",
  },
  {
    id: "D3",
    category: "Deployment Model",
    condition: "Data must stay on campus = No AND shared across partner institutions = Yes",
    outcome: "Community Cloud",
    rationale:
      "Multiple academic institutions or departments share common compliance policies and pool infrastructure costs.",
  },
  {
    id: "D4",
    category: "Deployment Model",
    condition: "Data must stay on campus = No AND not consortium-shared",
    outcome: "Public Cloud",
    rationale:
      "Without campus residency constraints, pay-as-you-go public cloud maximizes elasticity and avoids ₹2,40,000 upfront server CapEx.",
  },
  {
    id: "S1",
    category: "Service Model",
    condition: "OS-level control needed = Yes",
    outcome: "IaaS",
    rationale:
      "Root/OS access, custom kernel modules, or low-level networking cannot be met by PaaS or SaaS, requiring IaaS virtual machines.",
  },
  {
    id: "S2",
    category: "Service Model",
    condition:
      "OS-level control needed = No AND data on campus = No AND SaaS total <= cheapest PaaS/IaaS option",
    outcome: "SaaS",
    rationale:
      "When turnkey ₹150/user/month SaaS costs less than running custom PaaS or IaaS infrastructure and no campus residency applies, SaaS eliminates ops overhead.",
  },
  {
    id: "S3",
    category: "Service Model",
    condition: "OS-level control needed = No (all other custom workloads)",
    outcome: "PaaS",
    rationale:
      "Managed PaaS app instances (₹6/hr, 150 req/s) auto-scale one instance at a time with zero OS patching, making them ideal for custom apps without root needs.",
  },
];

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  triggeredRuleIds: string[];
  headline: string;
  reasons: string[];
  recommendedPricingPlan: string;
  peakToAvgRatio: number;
}

export function buildRecommendation(
  input: Required<WorkloadInput>,
  costs: CostOptionBreakdown[],
  elasticity: ElasticitySimulationResult
): RecommendationResult {
  const avgRps =
    input.trafficCurve.reduce((sum, v) => sum + v, 0) /
    input.trafficCurve.length;
  const peakRps = Math.max(...input.trafficCurve);
  const peakToAvgRatio =
    avgRps > 0 ? round2(peakRps / avgRps) : 1;

  const triggeredRuleIds: string[] = [];
  const reasons: string[] = [];

  // 1. Deployment model decision
  let deploymentModel: DeploymentModel;
  if (input.dataOnCampus) {
    if (peakToAvgRatio >= 2.0) {
      deploymentModel = "Hybrid";
      triggeredRuleIds.push("D1");
      reasons.push(
        `Rule D1 (Hybrid): Data must remain on campus, and your peak-to-average traffic ratio is ${peakToAvgRatio}x (≥ 2.0x), so keeping sensitive data on campus while bursting peaks to public cloud avoids over-buying peak hardware.`
      );
    } else {
      deploymentModel = "Private";
      triggeredRuleIds.push("D2");
      reasons.push(
        `Rule D2 (Private): Data must remain on campus and traffic is steady (${peakToAvgRatio}x peak-to-average < 2.0x), making a dedicated on-campus private cloud predictable and compliant.`
      );
    }
  } else if (input.communityShared) {
    deploymentModel = "Community";
    triggeredRuleIds.push("D3");
    reasons.push(
      `Rule D3 (Community): Data does not require strict single-campus isolation and the workload is shared across partner colleges/consortium members.`
    );
  } else {
    deploymentModel = "Public";
    triggeredRuleIds.push("D4");
    reasons.push(
      `Rule D4 (Public): Data does not need to stay on campus, enabling pay-as-you-go public cloud elasticity without ₹2,40,000 upfront server CapEx.`
    );
  }

  // 2. Service model decision
  const paasCost = costs.find((c) => c.id === "paas")!;
  const saasCost = costs.find((c) => c.id === "saas")!;
  const iaasCandidates = costs.filter((c) => c.serviceModel === "IaaS");
  const bestIaas = [...iaasCandidates].sort((a, b) => a.totalInr - b.totalInr)[0];
  const bestPaaSOrIaas =
    paasCost.totalInr <= bestIaas.totalInr ? paasCost : bestIaas;

  let serviceModel: ServiceModel;
  let recommendedPricingPlan: string;

  if (input.osControlNeeded) {
    serviceModel = "IaaS";
    triggeredRuleIds.push("S1");
    recommendedPricingPlan = bestIaas.name;
    reasons.push(
      `Rule S1 (IaaS): OS-level control is required, ruling out managed PaaS and turnkey SaaS. Among IaaS plans, ${bestIaas.name} is lowest at ₹${bestIaas.totalInr.toLocaleString("en-IN")}/mo.`
    );
  } else if (
    !input.dataOnCampus &&
    saasCost.totalInr <= bestPaaSOrIaas.totalInr
  ) {
    serviceModel = "SaaS";
    triggeredRuleIds.push("S2");
    recommendedPricingPlan = saasCost.name;
    reasons.push(
      `Rule S2 (SaaS): No OS-level control or campus residency is required, and SaaS for ${input.users} users (₹${saasCost.totalInr.toLocaleString("en-IN")}/mo) beats custom ${bestPaaSOrIaas.name} (₹${bestPaaSOrIaas.totalInr.toLocaleString("en-IN")}/mo).`
    );
  } else {
    serviceModel = "PaaS";
    triggeredRuleIds.push("S3");
    recommendedPricingPlan =
      paasCost.totalInr <= bestIaas.totalInr
        ? paasCost.name
        : `${paasCost.name} (alt. ${bestIaas.name})`;
    const costNote =
      paasCost.totalInr <= bestIaas.totalInr
        ? `PaaS (₹${paasCost.totalInr.toLocaleString("en-IN")}/mo) is also cheaper than your cheapest IaaS tier (${bestIaas.name} at ₹${bestIaas.totalInr.toLocaleString("en-IN")}/mo).`
        : `Note: ${bestIaas.name} (₹${bestIaas.totalInr.toLocaleString("en-IN")}/mo) offers lower raw compute than PaaS (₹${paasCost.totalInr.toLocaleString("en-IN")}/mo) if your team wants to manage VM patching.`;
    reasons.push(
      `Rule S3 (PaaS): No OS-level control is needed, so PaaS eliminates server/OS administration while scaling one 150 req/s instance at a time. ${costNote}`
    );
  }

  // 3. Elasticity & SLA insight
  if (elasticity.slaBreachHours.length > 0) {
    reasons.push(
      `Elasticity Warning: Because scale-up takes 1 hour, traffic ramps cause ${elasticity.slaBreachHours.length} SLA breach hour(s) (${elasticity.slaBreachLabels.join(", ")}). Consider keeping a warm buffer or using the Mixed Plan.`
    );
  } else {
    reasons.push(
      `Elasticity Fit: Auto-scaling saves ₹${elasticity.moneySavedByScalingInr.toLocaleString("en-IN")}/mo (${elasticity.overProvisioningWastePct}% waste eliminated vs fixed peak) with zero scale-up SLA breaches.`
    );
  }

  return {
    serviceModel,
    deploymentModel,
    triggeredRuleIds,
    headline: `${serviceModel} on ${deploymentModel} Cloud`,
    reasons,
    recommendedPricingPlan,
    peakToAvgRatio,
  };
}
