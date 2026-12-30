import {
  ABES_RATE_CARD,
  SYSTEM_PARAMETERS,
  type IaaSVmSize,
} from "@/config/cloudwise.config";
import type { WorkloadInput } from "@/lib/templates";
import { formatHourLabel } from "@/lib/templates";

export interface HourlySimulationPoint {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  activeInstances: number;
  fixedPeakInstances: number;
  isSlaBreach: boolean;
  isHardOverload: boolean;
  shortfallInstances: number;
  overProvisionedInstances: number;
}

export interface ElasticitySimulationResult {
  vmSize: IaaSVmSize;
  vmLabel: string;
  instanceCapacityReqPerSec: number;
  effectiveCapacityReqPerSec: number;
  hourly: HourlySimulationPoint[];
  peakNeededInstances: number;
  minNeededInstances: number;
  avgNeededInstances: number;
  dailyElasticInstanceHours: number;
  dailyFixedPeakInstanceHours: number;
  overProvisioningWastePct: number;
  fixedPeakMonthlyComputeInr: number;
  elasticMonthlyComputeInr: number;
  moneySavedByScalingInr: number;
  slaBreachHours: number[];
  slaBreachLabels: string[];
  hardOverloadHours: number[];
}

export interface CostOptionBreakdown {
  id:
    | "on_demand_iaas"
    | "reserved_iaas"
    | "mixed_iaas"
    | "paas"
    | "saas"
    | "on_premise";
  name: string;
  serviceModel: "IaaS" | "PaaS" | "SaaS" | "On-Premise";
  computeInr: number;
  storageInr: number;
  transferInr: number;
  totalInr: number;
  notes: string;
}

export interface MixedPlanCandidate {
  reservedCount: number;
  maxOnDemandCount: number;
  reservedComputeInr: number;
  onDemandComputeInr: number;
  totalMonthlyInr: number;
}

export interface MixedPlanResult {
  vmSize: IaaSVmSize;
  optimalReservedInstances: number;
  maxOnDemandBurstInstances: number;
  computeInr: number;
  storageInr: number;
  transferInr: number;
  totalInr: number;
  savingsVsOnDemandInr: number;
  savingsVsReservedInr: number;
  candidates: MixedPlanCandidate[];
}

export interface BreakEvenPoint {
  month: number;
  onPremCumulativeInr: number;
  cloudCumulativeInr: number;
}

export interface BreakEvenAnalysis {
  comparisonCloudOptionName: string;
  comparisonCloudMonthlyInr: number;
  onPremServersNeeded: number;
  onPremUpfrontCapexInr: number;
  onPremMonthlyUpkeepInr: number;
  breakEvenMonth: number | null;
  exactBreakEvenMonths: number | null;
  summary: string;
  points: BreakEvenPoint[];
}

export interface IaasTierComparison {
  vmSize: IaaSVmSize;
  label: string;
  peakInstances: number;
  onDemandTotalInr: number;
  reservedTotalInr: number;
  mixedTotalInr: number;
  slaBreachCount: number;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeInstancesNeeded(
  rps: number,
  instanceCapacityReqPerSec: number
): number {
  // Round product to avoid IEEE 754 drift (e.g. 100 * 0.3 = 30.000000000000004)
  const effectiveCapacity = Number(
    (instanceCapacityReqPerSec * SYSTEM_PARAMETERS.targetUtilisation).toFixed(6)
  );
  if (effectiveCapacity <= 0) {
    return SYSTEM_PARAMETERS.minInstances;
  }
  const needed = Math.ceil(rps / effectiveCapacity);
  return Math.max(SYSTEM_PARAMETERS.minInstances, needed);
}

export function simulateElasticity(
  trafficCurve: number[],
  vmSize: IaaSVmSize = "medium"
): ElasticitySimulationResult {
  const vmSpec = ABES_RATE_CARD.iaasVms[vmSize];
  const delay = Math.max(0, Math.floor(SYSTEM_PARAMETERS.scaleUpDelayHours));
  const effectiveCapacity = round2(
    vmSpec.capacityReqPerSec * SYSTEM_PARAMETERS.targetUtilisation
  );

  const needed = trafficCurve.map((rps) =>
    computeInstancesNeeded(rps, vmSpec.capacityReqPerSec)
  );
  const peakNeededInstances = Math.max(...needed);
  const minNeededInstances = Math.min(...needed);

  // Boot pipeline keyed by arrival hour. Hour 0 starts steady-state at needed[0].
  const arrivals = new Map<number, number>();
  let running = needed[0] ?? SYSTEM_PARAMETERS.minInstances;

  const hourly: HourlySimulationPoint[] = [];

  for (let hour = 0; hour < trafficCurve.length; hour++) {
    const rps = trafficCurve[hour];
    const desired = needed[hour];

    // 1. Bring newly booted instances online
    const arriving = arrivals.get(hour) ?? 0;
    if (arriving > 0) {
      running += arriving;
      arrivals.delete(hour);
    }

    // 2. Scale down immediately when running capacity exceeds demand
    if (running > desired) {
      running = desired;
    }

    // Cancel unneeded future boot orders if demand dropped below running + pending
    let pending = 0;
    for (const [futureHour, count] of arrivals.entries()) {
      if (futureHour > hour) {
        pending += count;
      }
    }
    if (running + pending > desired) {
      let excess = running + pending - desired;
      const futureHours = Array.from(arrivals.keys())
        .filter((h) => h > hour)
        .sort((a, b) => b - a);
      for (const futureHour of futureHours) {
        if (excess <= 0) break;
        const scheduled = arrivals.get(futureHour) ?? 0;
        const trimmed = Math.min(scheduled, excess);
        if (scheduled - trimmed <= 0) {
          arrivals.delete(futureHour);
        } else {
          arrivals.set(futureHour, scheduled - trimmed);
        }
        excess -= trimmed;
      }
      pending = Math.max(0, desired - running);
    }

    // 3. Request new instances if running + pending is below desired
    if (running + pending < desired) {
      const toLaunch = desired - (running + pending);
      if (delay === 0) {
        running += toLaunch;
      } else {
        const arrivalHour = hour + delay;
        arrivals.set(arrivalHour, (arrivals.get(arrivalHour) ?? 0) + toLaunch);
      }
    }

    const activeInstances = running;
    const isSlaBreach = activeInstances < desired;
    const isHardOverload = rps > activeInstances * vmSpec.capacityReqPerSec;

    hourly.push({
      hour,
      label: formatHourLabel(hour),
      rps,
      neededInstances: desired,
      activeInstances,
      fixedPeakInstances: peakNeededInstances,
      isSlaBreach,
      isHardOverload,
      shortfallInstances: Math.max(0, desired - activeInstances),
      overProvisionedInstances: Math.max(0, peakNeededInstances - desired),
    });
  }

  const dailyElasticInstanceHours = needed.reduce((sum, n) => sum + n, 0);
  const dailyFixedPeakInstanceHours =
    peakNeededInstances * SYSTEM_PARAMETERS.hoursPerDay;

  const overProvisioningWastePct =
    dailyFixedPeakInstanceHours > 0
      ? round2(
          ((dailyFixedPeakInstanceHours - dailyElasticInstanceHours) /
            dailyFixedPeakInstanceHours) *
            100
        )
      : 0;

  const fixedPeakMonthlyComputeInr = round2(
    dailyFixedPeakInstanceHours *
      SYSTEM_PARAMETERS.daysPerMonth *
      vmSpec.pricePerHourInr
  );
  const elasticMonthlyComputeInr = round2(
    dailyElasticInstanceHours *
      SYSTEM_PARAMETERS.daysPerMonth *
      vmSpec.pricePerHourInr
  );
  const moneySavedByScalingInr = round2(
    fixedPeakMonthlyComputeInr - elasticMonthlyComputeInr
  );

  const slaBreachHours = hourly
    .filter((pt) => pt.isSlaBreach)
    .map((pt) => pt.hour);
  const slaBreachLabels = hourly
    .filter((pt) => pt.isSlaBreach)
    .map((pt) => pt.label);
  const hardOverloadHours = hourly
    .filter((pt) => pt.isHardOverload)
    .map((pt) => pt.hour);

  return {
    vmSize,
    vmLabel: vmSpec.label,
    instanceCapacityReqPerSec: vmSpec.capacityReqPerSec,
    effectiveCapacityReqPerSec: effectiveCapacity,
    hourly,
    peakNeededInstances,
    minNeededInstances,
    avgNeededInstances: round2(dailyElasticInstanceHours / 24),
    dailyElasticInstanceHours,
    dailyFixedPeakInstanceHours,
    overProvisioningWastePct,
    fixedPeakMonthlyComputeInr,
    elasticMonthlyComputeInr,
    moneySavedByScalingInr,
    slaBreachHours,
    slaBreachLabels,
    hardOverloadHours,
  };
}

export function computeOptimalMixedPlan(
  trafficCurve: number[],
  vmSize: IaaSVmSize,
  storageInr: number,
  transferInr: number
): MixedPlanResult {
  const vmSpec = ABES_RATE_CARD.iaasVms[vmSize];
  const needed = trafficCurve.map((rps) =>
    computeInstancesNeeded(rps, vmSpec.capacityReqPerSec)
  );
  const peak = Math.max(...needed);
  const reservedHourlyRate =
    vmSpec.pricePerHourInr * (1 - ABES_RATE_CARD.reservedIaas.discountRate);

  const candidates: MixedPlanCandidate[] = [];
  let bestCandidate: MixedPlanCandidate | null = null;

  for (let reservedCount = 0; reservedCount <= peak; reservedCount++) {
    const reservedComputeInr = round2(
      reservedCount *
        ABES_RATE_CARD.reservedIaas.billedHoursPerMonth *
        reservedHourlyRate
    );

    let dailyOverflowHours = 0;
    let maxOnDemandCount = 0;
    for (const count of needed) {
      const overflow = Math.max(0, count - reservedCount);
      dailyOverflowHours += overflow;
      if (overflow > maxOnDemandCount) {
        maxOnDemandCount = overflow;
      }
    }

    const onDemandComputeInr = round2(
      dailyOverflowHours * SYSTEM_PARAMETERS.daysPerMonth * vmSpec.pricePerHourInr
    );
    const totalMonthlyInr = round2(
      reservedComputeInr + onDemandComputeInr + storageInr + transferInr
    );

    const candidate: MixedPlanCandidate = {
      reservedCount,
      maxOnDemandCount,
      reservedComputeInr,
      onDemandComputeInr,
      totalMonthlyInr,
    };
    candidates.push(candidate);

    if (
      !bestCandidate ||
      candidate.totalMonthlyInr < bestCandidate.totalMonthlyInr
    ) {
      bestCandidate = candidate;
    }
  }

  const chosen = bestCandidate!;
  const pureOnDemand = candidates[0].totalMonthlyInr;
  const pureReserved = candidates[candidates.length - 1].totalMonthlyInr;

  return {
    vmSize,
    optimalReservedInstances: chosen.reservedCount,
    maxOnDemandBurstInstances: chosen.maxOnDemandCount,
    computeInr: round2(chosen.reservedComputeInr + chosen.onDemandComputeInr),
    storageInr: round2(storageInr),
    transferInr: round2(transferInr),
    totalInr: chosen.totalMonthlyInr,
    savingsVsOnDemandInr: round2(pureOnDemand - chosen.totalMonthlyInr),
    savingsVsReservedInr: round2(pureReserved - chosen.totalMonthlyInr),
    candidates,
  };
}

export function computeMonthlyCosts(
  input: Required<WorkloadInput>,
  elasticity: ElasticitySimulationResult
): {
  options: CostOptionBreakdown[];
  mixedPlan: MixedPlanResult;
  iaasAllTiers: IaasTierComparison[];
  cheapestOption: CostOptionBreakdown;
  cheapestCloudInfraOption: CostOptionBreakdown;
} {
  const vmSize = input.vmSize;
  const vmSpec = ABES_RATE_CARD.iaasVms[vmSize];

  const storageInr = round2(
    input.storageGb * ABES_RATE_CARD.storage.pricePerGbMonthInr
  );
  const transferInr = round2(
    input.dataOutGb * ABES_RATE_CARD.dataTransferOut.pricePerGbInr
  );

  // 1. On-demand IaaS
  const onDemandCompute = elasticity.elasticMonthlyComputeInr;
  const onDemandOption: CostOptionBreakdown = {
    id: "on_demand_iaas",
    name: `On-Demand IaaS (${vmSpec.id.toUpperCase()})`,
    serviceModel: "IaaS",
    computeInr: onDemandCompute,
    storageInr,
    transferInr,
    totalInr: round2(onDemandCompute + storageInr + transferInr),
    notes: `${elasticity.dailyElasticInstanceHours} instance-hrs/day × 30 days @ ₹${vmSpec.pricePerHourInr}/hr`,
  };

  // 2. Reserved IaaS (40% off for all 720 hours, sized for peak)
  const reservedHourly =
    vmSpec.pricePerHourInr * (1 - ABES_RATE_CARD.reservedIaas.discountRate);
  const reservedCompute = round2(
    elasticity.peakNeededInstances *
      ABES_RATE_CARD.reservedIaas.billedHoursPerMonth *
      reservedHourly
  );
  const reservedOption: CostOptionBreakdown = {
    id: "reserved_iaas",
    name: `Reserved IaaS (${vmSpec.id.toUpperCase()}, 40% off)`,
    serviceModel: "IaaS",
    computeInr: reservedCompute,
    storageInr,
    transferInr,
    totalInr: round2(reservedCompute + storageInr + transferInr),
    notes: `${elasticity.peakNeededInstances} peak instance(s) × 720 hrs @ ₹${round2(reservedHourly)}/hr`,
  };

  // 3. Bonus: Mixed IaaS plan (reserved base + on-demand peak)
  const mixedPlan = computeOptimalMixedPlan(
    input.trafficCurve,
    vmSize,
    storageInr,
    transferInr
  );
  const mixedOption: CostOptionBreakdown = {
    id: "mixed_iaas",
    name: `Mixed IaaS (${mixedPlan.optimalReservedInstances} Res + Burst)`,
    serviceModel: "IaaS",
    computeInr: mixedPlan.computeInr,
    storageInr,
    transferInr,
    totalInr: mixedPlan.totalInr,
    notes: `${mixedPlan.optimalReservedInstances} reserved base + up to ${mixedPlan.maxOnDemandBurstInstances} on-demand burst`,
  };

  // 4. PaaS app instance (₹6/hr, 150 req/s, scales 1 instance at a time)
  const paasHourlyInstances = input.trafficCurve.map((rps) =>
    computeInstancesNeeded(rps, ABES_RATE_CARD.paas.capacityReqPerSec)
  );
  const paasDailyHours = paasHourlyInstances.reduce((sum, n) => sum + n, 0);
  const paasCompute = round2(
    paasDailyHours *
      SYSTEM_PARAMETERS.daysPerMonth *
      ABES_RATE_CARD.paas.pricePerHourInr
  );
  const paasOption: CostOptionBreakdown = {
    id: "paas",
    name: "PaaS App Instances",
    serviceModel: "PaaS",
    computeInr: paasCompute,
    storageInr,
    transferInr,
    totalInr: round2(paasCompute + storageInr + transferInr),
    notes: `${paasDailyHours} instance-hrs/day × 30 days @ ₹${ABES_RATE_CARD.paas.pricePerHourInr}/hr (150 req/s each)`,
  };

  // 5. SaaS subscription (₹150 per user/month, storage & transfer bundled)
  const saasCompute = round2(
    input.users * ABES_RATE_CARD.saas.pricePerUserPerMonthInr
  );
  const saasOption: CostOptionBreakdown = {
    id: "saas",
    name: "SaaS Subscription",
    serviceModel: "SaaS",
    computeInr: saasCompute,
    storageInr: 0,
    transferInr: 0,
    totalInr: saasCompute,
    notes: `${input.users} users × ₹${ABES_RATE_CARD.saas.pricePerUserPerMonthInr}/user/mo (storage & egress bundled)`,
  };

  // 6. On-Premise server (= VM Large, 400 req/s, ₹2,40,000 over 36 mo + ₹3,000/mo upkeep)
  const peakRps = Math.max(...input.trafficCurve);
  const onPremServers = computeInstancesNeeded(
    peakRps,
    ABES_RATE_CARD.onPremise.capacityReqPerSec
  );
  const monthlyAmortizedCapex =
    (ABES_RATE_CARD.onPremise.oneTimeCapexInr /
      ABES_RATE_CARD.onPremise.amortizationMonths) *
    onPremServers;
  const monthlyUpkeep =
    ABES_RATE_CARD.onPremise.monthlyUpkeepInr * onPremServers;
  const onPremCompute = round2(monthlyAmortizedCapex + monthlyUpkeep);
  const onPremOption: CostOptionBreakdown = {
    id: "on_premise",
    name: `On-Premise (${onPremServers}× Server)`,
    serviceModel: "On-Premise",
    computeInr: onPremCompute,
    storageInr: 0,
    transferInr: 0,
    totalInr: onPremCompute,
    notes: `${onPremServers} server(s): ₹${round2(monthlyAmortizedCapex)}/mo CapEx (36m) + ₹${monthlyUpkeep}/mo power & upkeep`,
  };

  const options = [
    onDemandOption,
    reservedOption,
    mixedOption,
    paasOption,
    saasOption,
    onPremOption,
  ];

  // Also compare all 3 IaaS VM sizes so user can inspect Small vs Medium vs Large economics
  const iaasAllTiers: IaasTierComparison[] = (
    ["small", "medium", "large"] as IaaSVmSize[]
  ).map((tier) => {
    const sim = simulateElasticity(input.trafficCurve, tier);
    const tierSpec = ABES_RATE_CARD.iaasVms[tier];
    const tierReserved = round2(
      sim.peakNeededInstances *
        720 *
        tierSpec.pricePerHourInr *
        (1 - ABES_RATE_CARD.reservedIaas.discountRate) +
        storageInr +
        transferInr
    );
    const tierMixed = computeOptimalMixedPlan(
      input.trafficCurve,
      tier,
      storageInr,
      transferInr
    );
    return {
      vmSize: tier,
      label: tierSpec.label,
      peakInstances: sim.peakNeededInstances,
      onDemandTotalInr: round2(
        sim.elasticMonthlyComputeInr + storageInr + transferInr
      ),
      reservedTotalInr: tierReserved,
      mixedTotalInr: tierMixed.totalInr,
      slaBreachCount: sim.slaBreachHours.length,
    };
  });

  const cheapestOption = [...options].sort((a, b) => a.totalInr - b.totalInr)[0];
  const cloudInfraCandidates = [
    onDemandOption,
    reservedOption,
    mixedOption,
    paasOption,
  ];
  const cheapestCloudInfraOption = [...cloudInfraCandidates].sort(
    (a, b) => a.totalInr - b.totalInr
  )[0];

  return {
    options,
    mixedPlan,
    iaasAllTiers,
    cheapestOption,
    cheapestCloudInfraOption,
  };
}

export function computeBreakEvenAnalysis(
  trafficCurve: number[],
  bestCloudOption: CostOptionBreakdown
): BreakEvenAnalysis {
  const peakRps = Math.max(...trafficCurve);
  const onPremServersNeeded = computeInstancesNeeded(
    peakRps,
    ABES_RATE_CARD.onPremise.capacityReqPerSec
  );
  const onPremUpfrontCapexInr =
    onPremServersNeeded * ABES_RATE_CARD.onPremise.oneTimeCapexInr;
  const onPremMonthlyUpkeepInr =
    onPremServersNeeded * ABES_RATE_CARD.onPremise.monthlyUpkeepInr;

  const cloudMonthly = bestCloudOption.totalInr;
  const horizonMonths = 48;
  const points: BreakEvenPoint[] = [];

  for (let month = 1; month <= horizonMonths; month++) {
    points.push({
      month,
      onPremCumulativeInr: round2(
        onPremUpfrontCapexInr + onPremMonthlyUpkeepInr * month
      ),
      cloudCumulativeInr: round2(cloudMonthly * month),
    });
  }

  let breakEvenMonth: number | null = null;
  let exactBreakEvenMonths: number | null = null;

  if (cloudMonthly > onPremMonthlyUpkeepInr) {
    const exact =
      onPremUpfrontCapexInr / (cloudMonthly - onPremMonthlyUpkeepInr);
    exactBreakEvenMonths = round2(exact);
    const ceilMonth = Math.ceil(exact);
    if (ceilMonth <= 120) {
      breakEvenMonth = ceilMonth;
    }
  }

  let summary: string;
  if (cloudMonthly <= onPremMonthlyUpkeepInr) {
    summary = `Never breaks even: ${bestCloudOption.name} (₹${cloudMonthly.toLocaleString("en-IN")}/mo) costs less than on-premise power & upkeep alone (₹${onPremMonthlyUpkeepInr.toLocaleString("en-IN")}/mo).`;
  } else if (breakEvenMonth !== null && breakEvenMonth <= 36) {
    summary = `On-premise breaks even at Month ${breakEvenMonth} (${exactBreakEvenMonths} mo exact) against ${bestCloudOption.name} within the 36-month hardware lifecycle.`;
  } else if (breakEvenMonth !== null) {
    summary = `On-premise breaks even only after Month ${breakEvenMonth} (${exactBreakEvenMonths} mo) — beyond the 36-month hardware refresh horizon, so cloud stays cheaper over 3 years.`;
  } else {
    summary = `Cloud stays cheaper for over 10 years against ₹${onPremUpfrontCapexInr.toLocaleString("en-IN")} upfront server CapEx.`;
  }

  return {
    comparisonCloudOptionName: bestCloudOption.name,
    comparisonCloudMonthlyInr: cloudMonthly,
    onPremServersNeeded,
    onPremUpfrontCapexInr,
    onPremMonthlyUpkeepInr,
    breakEvenMonth,
    exactBreakEvenMonths,
    summary,
    points,
  };
}
