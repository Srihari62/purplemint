import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchShellProfile } from "@/lib/workspace";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

async function DashboardShellLoader({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const supabase = await createClient();
  const { profile, isDemoMode } = await fetchShellProfile(supabase);

  return (
    <DashboardShell profile={profile} isDemoMode={isDemoMode}>
      {children}
    </DashboardShell>
  );
}

function DashboardLayoutFallback() {
  return (
    <div className="flex min-h-screen bg-white text-[#18171d]">
      <aside className="sticky top-0 flex h-screen w-[266px] shrink-0 flex-col border-r border-[#c0bebc] bg-[#f5f6f9] p-5 gap-4">
        <div className="h-6 w-36 rounded bg-[#e2e0e6]/70" />
        <div className="h-14 w-full rounded-[12px] bg-white/80 border border-[#e2e0e6]" />
        <div className="space-y-2 pt-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-9 w-full rounded-[10px] bg-white/60" />
          ))}
        </div>
      </aside>
      <div className="flex-1 p-8 text-sm text-[#5f5f69]">Loading workspace...</div>
    </div>
  );
}

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardLayoutFallback />}>
      <DashboardShellLoader>{children}</DashboardShellLoader>
    </Suspense>
  );
}
