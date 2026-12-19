import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_WEEKLY_HOURS } from "@/lib/theme";
import type { AvailabilitySettings, CreatorProfile, DateOverride } from "@/lib/types";
import { PublicBookingClient } from "@/components/booking/PublicBookingClient";

async function PublicBookingContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  await connection();
  const { username } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("creator_profiles")
    .select("*")
    .ilike("username", username)
    .maybeSingle();

  if (!profile) {
    notFound();
  }

  const [{ data: availability }, { data: overrides }] = await Promise.all([
    supabase
      .from("availability_settings")
      .select("*")
      .eq("creator_id", profile.id)
      .maybeSingle(),
    supabase
      .from("date_overrides")
      .select("*")
      .eq("creator_id", profile.id)
      .order("start_date", { ascending: true }),
  ]);

  const resolvedAvailability: AvailabilitySettings = (availability as AvailabilitySettings) ?? {
    id: "default",
    creator_id: profile.id,
    timezone: "Asia/Kolkata (IST)",
    weekly_hours: DEFAULT_WEEKLY_HOURS,
    break_minutes: 15,
    notice_hours: 24,
    book_ahead_days: 30,
    video_30_price_inr: 1500,
    voice_15_price_inr: 800,
    brand_30_price_inr: 5000,
  };

  return (
    <PublicBookingClient
      profile={profile as CreatorProfile}
      availability={resolvedAvailability}
      overrides={(overrides ?? []) as DateOverride[]}
    />
  );
}

export default function PublicBookingPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fafaf8] p-8 text-sm text-[#5f5f69]">Loading booking calendar...</div>}>
      <PublicBookingContent params={params} />
    </Suspense>
  );
}
