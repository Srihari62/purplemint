import { renderDashboardModule } from "@/components/dashboard/ModulePlaceholderView";
export default async function WalletPage() {
  return renderDashboardModule("wallet", "Wallet & Earnings", "Payouts, held call escrows, and membership revenue.");
}
