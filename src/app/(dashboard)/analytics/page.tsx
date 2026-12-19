import { renderDashboardModule } from "@/components/dashboard/ModulePlaceholderView";
export default async function AnalyticsPage() {
  return renderDashboardModule("analytics", "Analytics", "Website visits, conversion rates, and call revenue metrics.");
}
