import { renderDashboardModule } from "@/components/dashboard/ModulePlaceholderView";
export default async function MessagesPage() {
  return renderDashboardModule("messages", "Messages", "Direct fan enquiries and brand collaboration threads.");
}
