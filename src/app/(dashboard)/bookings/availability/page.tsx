import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchDashboardWorkspace } from "@/lib/workspace";
import { AvailabilityClient } from "@/components/dashboard/AvailabilityClient";

async function AvailabilityContent() {
  await connection();
  const supabase = await createClient();
  const bundle = await fetchDashboardWorkspace(supabase);

  return (
    <AvailabilityClient
      initialProfile={bundle.profile}
      initialSettings={bundle.availability}
      initialOverrides={bundle.overrides}
      initialBookings={bundle.bookings}
      isDemoMode={bundle.isDemoMode}
    />
  );
}

export default function AvailabilityPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1160px] px-8 py-8 flex flex-col gap-6 animate-pulse">
          <div className="h-8 w-56 rounded bg-[#f1f0ec]" />
          <div className="h-96 rounded-[16px] bg-[#f5f6f9]" />
        </div>
      }
    >
      <AvailabilityContent />
    </Suspense>
  );
}
