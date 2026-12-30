import { evaluateWorkload } from "@/lib/advisor";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";
import { WorkloadAdvisorClient } from "@/components/WorkloadAdvisorClient";

export default function HomePage() {
  const defaultTemplate = WORKLOAD_TEMPLATES[0];
  const initialEstimate = evaluateWorkload(defaultTemplate.input);

  return <WorkloadAdvisorClient initialEstimate={initialEstimate} />;
}
