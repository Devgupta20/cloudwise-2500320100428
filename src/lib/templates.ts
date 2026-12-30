import type { IaaSVmSize } from "@/config/cloudwise.config";

export interface WorkloadInput {
  name?: string;
  users: number;
  trafficCurve: number[];
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  communityShared?: boolean;
  vmSize?: IaaSVmSize;
}

export interface WorkloadTemplate {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  input: Required<WorkloadInput>;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    title: "College ERP (ABES Portal)",
    subtitle: "Morning attendance & daytime academic portal with campus data mandate",
    badge: "Campus + Spiky",
    input: {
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
  {
    id: "food-delivery",
    title: "Food Delivery (Campus Eats)",
    subtitle: "Startup app with sharp lunch & dinner spikes, public cloud ready",
    badge: "High Elasticity",
    input: {
      name: "Campus Eats Delivery App",
      users: 800,
      trafficCurve: [
        15, 8, 5, 4, 4, 8, 20, 45, 70, 85, 140, 340,
        420, 290, 130, 85, 95, 160, 310, 480, 450, 320, 160, 55,
      ],
      storageGb: 120,
      dataOutGb: 350,
      osControlNeeded: false,
      dataOnCampus: false,
      communityShared: false,
      vmSize: "medium",
    },
  },
  {
    id: "exam-portal",
    title: "End-Sem Result Day",
    subtitle: "Massive morning surge when semester grades publish",
    badge: "SLA Stress Test",
    input: {
      name: "University Result Portal",
      users: 2500,
      trafficCurve: [
        10, 10, 10, 12, 15, 25, 60, 180, 520, 780, 690, 540,
        410, 320, 240, 190, 140, 110, 90, 70, 50, 35, 20, 12,
      ],
      storageGb: 80,
      dataOutGb: 600,
      osControlNeeded: false,
      dataOnCampus: true,
      communityShared: false,
      vmSize: "large",
    },
  },
  {
    id: "ml-sandbox",
    title: "AI / Custom Kernel Startup",
    subtitle: "Steady workload requiring root OS packages and custom libraries",
    badge: "IaaS / OS Control",
    input: {
      name: "Incubation AI Sandbox",
      users: 40,
      trafficCurve: [
        120, 115, 110, 110, 115, 130, 160, 210, 240, 260, 270, 265,
        255, 260, 275, 280, 265, 240, 210, 190, 175, 160, 145, 130,
      ],
      storageGb: 500,
      dataOutGb: 220,
      osControlNeeded: true,
      dataOnCampus: false,
      communityShared: false,
      vmSize: "medium",
    },
  },
];

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}
