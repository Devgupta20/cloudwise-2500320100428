/**
 * Central CloudWise configuration file.
 * All hackathon Page 1 system parameters and ABES Cloud rate card values live here
 * so any parameter change updates calculations, charts, APIs, and docs uniformly.
 */

export type IaaSVmSize = "small" | "medium" | "large";

export interface VmTierSpec {
  id: IaaSVmSize;
  label: string;
  vcpu: number;
  ramGb: number;
  pricePerHourInr: number;
  capacityReqPerSec: number;
}

export const HACKATHON_IDENTITY = {
  appName: "CloudWise",
  rollNo: "2500320100428",
  studentName: "Dev Gupta",
  section: "CSE 15",
  problem: 2 as const,
  githubUser: "Devgupta20",
  configPath: "src/config/cloudwise.config.ts",
} as const;

export const SYSTEM_PARAMETERS = {
  /** Target utilisation per instance (70%) */
  targetUtilisation: 0.7,
  /** Minimum instances active at every hour */
  minInstances: 1,
  /** Hours before newly requested scale-up instances begin serving traffic */
  scaleUpDelayHours: 1,
  /** Billing period length for monthly cost comparison */
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 30 * 24, // 720 hours
} as const;

export const ABES_RATE_CARD = {
  currency: "INR",
  currencySymbol: "₹",
  iaasVms: {
    small: {
      id: "small",
      label: "IaaS VM Small (2 vCPU, 4 GB)",
      vcpu: 2,
      ramGb: 4,
      pricePerHourInr: 4,
      capacityReqPerSec: 100,
    },
    medium: {
      id: "medium",
      label: "IaaS VM Medium (4 vCPU, 8 GB)",
      vcpu: 4,
      ramGb: 8,
      pricePerHourInr: 8,
      capacityReqPerSec: 200,
    },
    large: {
      id: "large",
      label: "IaaS VM Large (8 vCPU, 16 GB)",
      vcpu: 8,
      ramGb: 16,
      pricePerHourInr: 16,
      capacityReqPerSec: 400,
    },
  } satisfies Record<IaaSVmSize, VmTierSpec>,
  reservedIaas: {
    discountRate: 0.4, // 40% off on-demand rate
    billedHoursPerMonth: 720, // charged for all 720 hours
  },
  paas: {
    label: "PaaS app instance",
    pricePerHourInr: 6,
    capacityReqPerSec: 150,
  },
  saas: {
    label: "SaaS subscription",
    pricePerUserPerMonthInr: 150,
    capacityLabel: "Unlimited",
  },
  onPremise: {
    label: "On-premise server (= VM Large)",
    oneTimeCapexInr: 240000,
    amortizationMonths: 36,
    monthlyUpkeepInr: 3000,
    capacityReqPerSec: 400,
  },
  storage: {
    label: "Cloud Storage",
    pricePerGbMonthInr: 2,
  },
  dataTransferOut: {
    label: "Data transfer out",
    pricePerGbInr: 5,
  },
} as const;
