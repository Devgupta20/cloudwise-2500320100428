import type { WorkloadInput } from "@/lib/templates";
import {
  computeBreakEvenAnalysis,
  computeMonthlyCosts,
  simulateElasticity,
  type BreakEvenAnalysis,
  type CostOptionBreakdown,
  type ElasticitySimulationResult,
  type IaasTierComparison,
  type MixedPlanResult,
} from "@/lib/calculator";
import {
  buildRecommendation,
  type RecommendationResult,
} from "@/lib/recommendation";
import { SYSTEM_PARAMETERS, ABES_RATE_CARD } from "@/config/cloudwise.config";

export interface EstimateResult {
  input: Required<WorkloadInput>;
  systemParameters: typeof SYSTEM_PARAMETERS;
  rateCardSummary: {
    vmSize: string;
    vmPricePerHourInr: number;
    vmCapacityReqPerSec: number;
    paasPricePerHourInr: number;
    paasCapacityReqPerSec: number;
    saasPricePerUserInr: number;
    storagePerGbMonthInr: number;
    transferPerGbInr: number;
  };
  recommendation: RecommendationResult;
  costComparison: {
    options: CostOptionBreakdown[];
    mixedPlan: MixedPlanResult;
    iaasAllTiers: IaasTierComparison[];
    cheapestOption: CostOptionBreakdown;
    cheapestCloudInfraOption: CostOptionBreakdown;
  };
  elasticity: ElasticitySimulationResult;
  breakEven: BreakEvenAnalysis;
}

export function evaluateWorkload(input: Required<WorkloadInput>): EstimateResult {
  const elasticity = simulateElasticity(input.trafficCurve, input.vmSize);
  const costComparison = computeMonthlyCosts(input, elasticity);
  const breakEven = computeBreakEvenAnalysis(
    input.trafficCurve,
    costComparison.cheapestCloudInfraOption
  );
  const recommendation = buildRecommendation(
    input,
    costComparison.options,
    elasticity
  );
  const vmSpec = ABES_RATE_CARD.iaasVms[input.vmSize];

  return {
    input,
    systemParameters: SYSTEM_PARAMETERS,
    rateCardSummary: {
      vmSize: vmSpec.label,
      vmPricePerHourInr: vmSpec.pricePerHourInr,
      vmCapacityReqPerSec: vmSpec.capacityReqPerSec,
      paasPricePerHourInr: ABES_RATE_CARD.paas.pricePerHourInr,
      paasCapacityReqPerSec: ABES_RATE_CARD.paas.capacityReqPerSec,
      saasPricePerUserInr: ABES_RATE_CARD.saas.pricePerUserPerMonthInr,
      storagePerGbMonthInr: ABES_RATE_CARD.storage.pricePerGbMonthInr,
      transferPerGbInr: ABES_RATE_CARD.dataTransferOut.pricePerGbInr,
    },
    recommendation,
    costComparison,
    elasticity,
    breakEven,
  };
}
