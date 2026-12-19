import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchDashboardWorkspace } from "@/lib/workspace";
import { CallsDashboardClient } from "@/components/dashboard/CallsDashboardClient";

async function BookingsContent() {
  await connection();
  const supabase = await createClient();
  const bundle = await fetchDashboardWorkspace(supabase);

  return (
    <CallsDashboardClient
      initialProfile={bundle.profile}
      initialBookings={bundle.bookings}
      isDemoMode={bundle.isDemoMode}
    />
  );
}

export default function BookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1180px] px-8 py-8 flex flex-col gap-6 animate-pulse">
          <div className="h-8 w-44 rounded bg-[#f1f0ec]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-[10px] bg-[#f5f6f9]" />
            ))}
          </div>
        </div>
      }
    >
      <BookingsContent />
    </Suspense>
  );
}
