import { z } from "zod";
import type { WorkloadInput } from "@/lib/templates";

export const workloadInputSchema = z.object({
  name: z
    .string()
    .trim()
    .max(120, "Scenario name must be 120 characters or fewer")
    .optional(),
  users: z
    .number({ invalid_type_error: "Users must be a number" })
    .int("Users must be a whole integer")
    .min(1, "Users must be at least 1")
    .max(10_000_000, "Users cannot exceed 10,000,000"),
  trafficCurve: z
    .array(
      z
        .number({ invalid_type_error: "Each hourly traffic value must be a number" })
        .finite("Traffic values must be finite numbers")
        .min(0, "Hourly requests/sec cannot be negative")
        .max(10_000_000, "Hourly requests/sec cannot exceed 10,000,000")
    )
    .length(24, "Traffic curve must contain exactly 24 hourly req/s values"),
  storageGb: z
    .number({ invalid_type_error: "Storage GB must be a number" })
    .finite("Storage GB must be finite")
    .min(0, "Storage GB cannot be negative")
    .max(10_000_000, "Storage GB cannot exceed 10,000,000"),
  dataOutGb: z
    .number({ invalid_type_error: "Data transfer out GB must be a number" })
    .finite("Data transfer out GB must be finite")
    .min(0, "Data transfer out GB cannot be negative")
    .max(10_000_000, "Data transfer out GB cannot exceed 10,000,000"),
  osControlNeeded: z.boolean({
    invalid_type_error: "osControlNeeded must be true or false",
  }),
  dataOnCampus: z.boolean({
    invalid_type_error: "dataOnCampus must be true or false",
  }),
  communityShared: z.boolean().optional().default(false),
  vmSize: z.enum(["small", "medium", "large"]).optional().default("medium"),
});

export function validateWorkloadInput(raw: unknown):
  | { success: true; data: Required<WorkloadInput> }
  | { success: false; error: string; issues: { field: string; message: string }[] } {
  const parsed = workloadInputSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));
    return {
      success: false,
      error: issues.map((i) => `${i.field}: ${i.message}`).join("; "),
      issues,
    };
  }

  return {
    success: true,
    data: {
      name: parsed.data.name || "Untitled Workload",
      users: parsed.data.users,
      trafficCurve: parsed.data.trafficCurve,
      storageGb: parsed.data.storageGb,
      dataOutGb: parsed.data.dataOutGb,
      osControlNeeded: parsed.data.osControlNeeded,
      dataOnCampus: parsed.data.dataOnCampus,
      communityShared: parsed.data.communityShared ?? false,
      vmSize: parsed.data.vmSize ?? "medium",
    },
  };
}
