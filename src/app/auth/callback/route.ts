import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const { data: profile } = await supabase
        .from("creator_profiles")
        .select("onboarding_completed")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (profile?.onboarding_completed) {
        return NextResponse.redirect(`${origin}/bookings`);
      }
      return NextResponse.redirect(`${origin}${next || "/onboarding"}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth?error=oauth_callback_failed`);
}
