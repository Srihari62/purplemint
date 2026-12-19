import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const raw = typeof body?.identifier === "string" ? body.identifier : "";
    const normalized = raw.trim().toLowerCase();

    if (!normalized) {
      return NextResponse.json({ exists: false, onboardingCompleted: false });
    }

    const hash = createHash("sha256").update(normalized).digest("hex");
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("account_directory")
      .select("onboarding_completed")
      .eq("identifier_hash", hash)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ exists: false, onboardingCompleted: false });
    }

    return NextResponse.json({
      exists: Boolean(data),
      onboardingCompleted: Boolean(data?.onboarding_completed),
    });
  } catch {
    return NextResponse.json({ exists: false, onboardingCompleted: false });
  }
}
