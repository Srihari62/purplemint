import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchDashboardWorkspace } from "@/lib/workspace";
import {
  ModuleViewsClient,
  type DashboardModuleKey,
} from "@/components/dashboard/ModuleViewsClient";

async function ModuleContent({
  moduleKey,
  title,
  description,
}: {
  moduleKey: DashboardModuleKey;
  title: string;
  description: string;
}) {
  await connection();
  const supabase = await createClient();
  const bundle = await fetchDashboardWorkspace(supabase);

  return (
    <ModuleViewsClient
      moduleKey={moduleKey}
      title={title}
      description={description}
      profile={bundle.profile}
      bookings={bundle.bookings}
    />
  );
}

export function renderDashboardModule(
  moduleKey: DashboardModuleKey,
  title: string,
  description: string
) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1180px] px-8 py-8 flex flex-col gap-6 animate-pulse">
          <div className="h-8 w-52 rounded bg-[#f1f0ec]" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-28 rounded-[14px] bg-[#f5f6f9]" />
            <div className="h-28 rounded-[14px] bg-[#f5f6f9]" />
            <div className="h-28 rounded-[14px] bg-[#f5f6f9]" />
          </div>
          <div className="h-72 rounded-[16px] bg-[#f5f6f9]" />
        </div>
      }
    >
      <ModuleContent moduleKey={moduleKey} title={title} description={description} />
    </Suspense>
  );
}
