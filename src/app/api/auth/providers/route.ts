import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,
      {
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        },
        cache: "no-store",
      }
    );
    const data = await res.json();
    return NextResponse.json({
      google: Boolean(data?.external?.google),
      apple: Boolean(data?.external?.apple),
      phone: Boolean(data?.external?.phone),
      mailerAutoconfirm: Boolean(data?.mailer_autoconfirm),
      customEmailConfigured: Boolean(process.env.RESEND_API_KEY),
    });
  } catch {
    return NextResponse.json({
      google: false,
      apple: false,
      phone: false,
      mailerAutoconfirm: false,
      customEmailConfigured: Boolean(process.env.RESEND_API_KEY),
    });
  }
}
