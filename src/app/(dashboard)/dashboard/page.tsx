import { renderDashboardModule } from "@/components/dashboard/ModulePlaceholderView";
export default async function DashboardHomePage() {
  return renderDashboardModule("home", "Home", "Overview of your creator storefront, bookings, and audience activity.");
}
