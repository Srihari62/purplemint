import { NextResponse } from "next/server";
import { buildVerificationEmailHtml } from "@/lib/email-template";

export async function POST(request: Request) {
  try {
    const { email, previewOnly } = await request.json();
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!cleanEmail) {
      return NextResponse.json({ error: "Email required" }, { status: 400 });
    }

    const sampleHtml = buildVerificationEmailHtml({
      email: cleanEmail,
      otpCode: "{{ .Token }}",
      confirmUrl: "{{ .ConfirmationURL }}",
    });

    if (previewOnly || !process.env.RESEND_API_KEY) {
      return NextResponse.json({
        delivered: false,
        reason: process.env.RESEND_API_KEY ? "preview" : "no_smtp_key",
        htmlPreview: sampleHtml,
      });
    }

    // Send branded Creators.app confirmation note if Resend API key is set
    const fromAddr = process.env.RESEND_FROM_EMAIL || "Creators.app <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddr,
        to: [cleanEmail],
        subject: "Verify your Creators.app account",
        html: buildVerificationEmailHtml({
          email: cleanEmail,
          confirmUrl: `${new URL(request.url).origin}/auth`,
        }),
      }),
    });

    return NextResponse.json({
      delivered: res.ok,
      htmlPreview: sampleHtml,
    });
  } catch {
    return NextResponse.json({ delivered: false }, { status: 500 });
  }
}
