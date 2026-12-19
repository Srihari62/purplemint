"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LoFiLandingBackdrop } from "@/components/LoFiLandingBackdrop";
import { buildVerificationEmailHtml } from "@/lib/email-template";
import { sha256Hex } from "@/lib/workspace";

type AuthStep =
  | "3a-email"
  | "3a-phone"
  | "3b-existing-password"
  | "3b-recovery-1"
  | "3b-recovery-2"
  | "3c-new-password"
  | "3e-otp";

const COUNTRY_CODES = [
  { code: "+91", label: "IN +91", flag: "🇮🇳" },
  { code: "+1", label: "US +1", flag: "🇺🇸" },
  { code: "+44", label: "UK +44", flag: "🇬🇧" },
  { code: "+971", label: "UAE +971", flag: "🇦🇪" },
];

export function AuthFlow() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState<AuthStep>("3a-email");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [otpMode, setOtpMode] = useState<"phone" | "email-signup">("phone");
  const [resendSeconds, setResendSeconds] = useState(30);

  // Generated 6-digit phone OTP shown in floating popup for testing/login
  const [phoneOtpPopup, setPhoneOtpPopup] = useState<string | null>(null);
  const [activePhoneOtp, setActivePhoneOtp] = useState<string>("482910");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNote, setInfoNote] = useState<string | null>(null);
  const [recoveryResent, setRecoveryResent] = useState(false);

  const [providerFlags, setProviderFlags] = useState({
    google: false,
    apple: false,
    phone: false,
    mailerAutoconfirm: false,
  });
  const [oauthSetupModal, setOauthSetupModal] = useState<"google" | "apple" | null>(null);
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/providers")
      .then((r) => r.json())
      .then((d) => setProviderFlags(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (step !== "3e-otp" || resendSeconds <= 0) return;
    const t = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [step, resendSeconds]);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const cleanDigits = phoneNumber.replace(/\D/g, "");
  const isPhoneValid = cleanDigits.length >= 10;
  const fullPhone = `${countryCode} ${phoneNumber.trim()}`;
  const normalizedPhone = `${countryCode}${cleanDigits}`;

  const hasMinLen = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);
  const isStrongPassword = hasMinLen && hasLetter && hasNumber && hasSymbol;

  function generateOtp(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  async function handleEmailContinue(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoNote(null);

    if (!isEmailValid) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/check-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      setPassword("");
      setShowPassword(false);
      if (data.exists) {
        setStep("3b-existing-password");
      } else {
        setStep("3c-new-password");
      }
    } catch {
      setStep("3c-new-password");
    } finally {
      setLoading(false);
    }
  }

  async function handlePhoneContinue(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoNote(null);

    if (!isPhoneValid) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);
    try {
      // Trigger native Supabase SMS OTP if enabled, and show OTP popup for direct testing/login
      if (providerFlags.phone) {
        await supabase.auth.signInWithOtp({ phone: normalizedPhone });
      }
      const code = generateOtp();
      setActivePhoneOtp(code);
      setPhoneOtpPopup(code);
      setOtpMode("phone");
      setOtpDigits(["", "", "", "", "", ""]);
      setResendSeconds(30);
      setStep("3e-otp");
    } finally {
      setLoading(false);
    }
  }

  async function routeAfterSignIn(userId: string) {
    const { data: profile } = await supabase
      .from("creator_profiles")
      .select("onboarding_completed")
      .eq("user_id", userId)
      .maybeSingle();

    if (profile?.onboarding_completed) {
      router.push("/bookings");
    } else {
      router.push("/onboarding");
    }
  }

  async function handleExistingLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInErr) {
        if (signInErr.message.toLowerCase().includes("email not confirmed")) {
          setOtpMode("email-signup");
          setOtpDigits(["", "", "", "", "", ""]);
          setResendSeconds(30);
          setInfoNote("Your account still needs email confirmation. Check your inbox or click Resend below.");
          setStep("3e-otp");
          return;
        }
        setError("Incorrect password. Please try again or reset your password.");
        return;
      }

      if (data.user) {
        await routeAfterSignIn(data.user.id);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoNote(null);

    if (!isStrongPassword) {
      setError("Use 8+ characters with a mix of letters, numbers & symbols.");
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const origin = typeof window !== "undefined" ? window.location.origin : "";

      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback`,
        },
      });

      if (signUpErr) {
        if (signUpErr.message.toLowerCase().includes("already")) {
          setError("An account with this email already exists. Switching to Log In.");
          setStep("3b-existing-password");
          return;
        }
        if (signUpErr.message.toLowerCase().includes("rate limit")) {
          setError("Supabase shared email limit reached. Configure custom SMTP in Supabase Dashboard or wait a few minutes.");
          return;
        }
        setError(signUpErr.message);
        return;
      }

      if (data.session && data.user) {
        router.push("/onboarding");
        return;
      }

      fetch("/api/auth/send-email-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      }).catch(() => {});

      setOtpMode("email-signup");
      setOtpDigits(["", "", "", "", "", ""]);
      setResendSeconds(30);
      setInfoNote(
        "Supabase sent a verification email to your inbox. Enter the 6-digit code or click the confirmation link inside."
      );
      setStep("3e-otp");
    } finally {
      setLoading(false);
    }
  }

  async function handleSendRecoveryEmail() {
    setError(null);
    setRecoveryResent(false);
    setLoading(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: `${origin}/auth/callback?next=/bookings` }
      );
      if (resetErr) {
        setError(resetErr.message);
        return;
      }
      setStep("3b-recovery-2");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setError(null);
    setResendSeconds(30);
    if (otpMode === "email-signup") {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error: resendErr } = await supabase.auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: `${origin}/auth/callback` },
      });
      if (resendErr) setError(resendErr.message);
      else setInfoNote("Verification email re-sent. Check your inbox and spam folder.");
    } else {
      const code = generateOtp();
      setActivePhoneOtp(code);
      setPhoneOtpPopup(code);
      if (providerFlags.phone) {
        await supabase.auth.signInWithOtp({ phone: normalizedPhone });
      }
    }
  }

  async function handleCheckEmailLinkVerified() {
    setError(null);
    setLoading(true);
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (signInErr) {
        setError("Email is not confirmed yet — click the link in your inbox or enter your 6-digit OTP.");
        return;
      }
      if (data.user) {
        await routeAfterSignIn(data.user.id);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const code = otpDigits.join("");
    if (code.length < 6) {
      setError("Please enter all 6 digits of your verification code.");
      return;
    }

    setLoading(true);
    try {
      if (otpMode === "email-signup") {
        let verifiedUserId: string | null = null;

        const signupAttempt = await supabase.auth.verifyOtp({
          email: email.trim().toLowerCase(),
          token: code,
          type: "signup",
        });

        if (signupAttempt.data?.user) {
          verifiedUserId = signupAttempt.data.user.id;
        } else {
          const emailOtpAttempt = await supabase.auth.verifyOtp({
            email: email.trim().toLowerCase(),
            token: code,
            type: "email",
          });
          if (emailOtpAttempt.data?.user) {
            verifiedUserId = emailOtpAttempt.data.user.id;
          } else {
            setError("Incorrect verification code. Please check and try again.");
            return;
          }
        }

        if (verifiedUserId) {
          await routeAfterSignIn(verifiedUserId);
        }
        return;
      }

      // Phone OTP verification
      if (providerFlags.phone) {
        const { data: smsData } = await supabase.auth.verifyOtp({
          phone: normalizedPhone,
          token: code,
          type: "sms",
        });
        if (smsData?.user) {
          setPhoneOtpPopup(null);
          await routeAfterSignIn(smsData.user.id);
          return;
        }
      }

      if (code === activePhoneOtp) {
        setPhoneOtpPopup(null);
        const aliasEmail = `phone_${cleanDigits}@phone.creators.app`;
        const deterministicPass = `Cm!${cleanDigits}Auth#99`;

        // Try signing in if returning phone user
        const signInAttempt = await supabase.auth.signInWithPassword({
          email: aliasEmail,
          password: deterministicPass,
        });

        if (signInAttempt.data.user) {
          await routeAfterSignIn(signInAttempt.data.user.id);
          return;
        }

        // New phone user -> register real Supabase session and store hashed phone in directory
        const signUpAttempt = await supabase.auth.signUp({
          email: aliasEmail,
          password: deterministicPass,
          options: { data: { phone_display: fullPhone } },
        });

        if (signUpAttempt.data.user) {
          if (typeof window !== "undefined") {
            sessionStorage.setItem("creators_pending_phone", normalizedPhone);
          }
          const phoneHash = await sha256Hex(normalizedPhone);
          await supabase.from("account_directory").upsert(
            {
              identifier_hash: phoneHash,
              user_id: signUpAttempt.data.user.id,
              onboarding_completed: false,
            },
            { onConflict: "identifier_hash" }
          );
          router.push("/onboarding");
          return;
        }

        setError(signUpAttempt.error?.message || "Could not sign in with this mobile number.");
        return;
      }

      setError("Incorrect verification code. Please check the OTP popup and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: "google" | "apple") {
    setError(null);
    const enabled = provider === "google" ? providerFlags.google : providerFlags.apple;

    if (!enabled) {
      setOauthSetupModal(provider);
      return;
    }

    setLoading(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${origin}/auth/callback`,
          queryParams: provider === "google" ? { prompt: "select_account" } : undefined,
        },
      });
      if (oauthErr) {
        setOauthSetupModal(provider);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleOtpChange(idx: number, val: string) {
    if (error) setError(null);
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      const next = [...otpDigits];
      next[idx] = "";
      setOtpDigits(next);
      return;
    }

    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((c, i) => (next[i] = c));
      setOtpDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[idx] = clean;
    setOtpDigits(next);
    if (idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  }

  const is3a = step === "3a-email" || step === "3a-phone";
  const otpComplete = otpDigits.every((d) => d.length === 1);
  const previewHtml = buildVerificationEmailHtml({
    email: email || "creator@creators.app",
    otpCode: "482910",
    confirmUrl: "https://creators.app/auth/callback",
  });

  return (
    <div className="relative min-h-screen w-full flex flex-col overflow-hidden">
      <LoFiLandingBackdrop />
      <div
        className={`fixed inset-0 ${
          is3a
            ? "backdrop-blur-[2px] bg-[#ffffffcc]"
            : "backdrop-blur-[9.3px] bg-[#ffffff80]"
        }`}
      />

      {/* Interactive Top Navbar so users can return to the landing page or explore during Login / Signup */}
      <header className="relative z-20 h-[72px] w-full border-b border-[#e2e0e6] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-[28px] items-center justify-center rounded-[7px] bg-[#18171d] text-[14px] font-bold text-white shadow-xs">
              C
            </span>
            <span className="text-[18px] font-bold tracking-[-0.02em] text-[#18171d]">
              Creators.app
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[14px] font-medium text-[#5f5f69]">
            <Link href="/" className="hover:text-[#18171d] transition-colors">
              Home
            </Link>
            <Link href="/aanya" className="hover:text-[#18171d] transition-colors">
              Creator Site
            </Link>
            <Link href="/bookings" className="hover:text-[#18171d] transition-colors">
              Bookings
            </Link>
            <Link href="/book/aanya" className="hover:text-[#18171d] transition-colors">
              Public Booking
            </Link>
          </nav>

          <Link
            href="/"
            className="rounded-[8px] border border-[#e2e0e6] bg-white px-4 py-2 text-[13px] font-semibold text-[#353241] hover:bg-[#fafaf8] transition-colors"
          >
            ← Back to Home
          </Link>
        </div>
      </header>

      <div className="relative z-10 flex flex-1 items-center justify-center p-4">

      {/* Floating SMS OTP Notification Popup for Phone Login Testing */}
      {phoneOtpPopup && step === "3e-otp" && otpMode === "phone" && (
        <div className="fixed top-[88px] right-6 z-50 w-[330px] rounded-[16px] border border-[#e2e0e6] bg-white p-4 shadow-[0_12px_36px_rgba(0,0,0,0.16)] flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-block rounded-full bg-[#eaf7ef] px-2.5 py-0.5 text-[10px] font-semibold text-[#1a9e58]">
                SMS · DEMO OTP
              </span>
              <p className="mt-1 text-[13px] font-medium text-[#353241]">
                Code sent to <strong className="text-[#18171d]">{fullPhone}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPhoneOtpPopup(null)}
              className="text-[#8a8a96] hover:text-[#18171d] text-[13px] cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div className="flex items-center justify-between rounded-[10px] bg-[#f5f6f9] border border-[#e2e0e6] px-3.5 py-2.5">
            <span className="font-mono text-[22px] font-bold tracking-[6px] text-[#18171d]">
              {phoneOtpPopup}
            </span>
            <button
              type="button"
              onClick={() => {
                setOtpDigits(phoneOtpPopup.split(""));
                setError(null);
              }}
              className="rounded-[8px] bg-[#18171d] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
            >
              Fill code
            </button>
          </div>
        </div>
      )}

      {/* Auth Card (560px exact per Figma 3a..3e) */}
      <div className="relative z-10 w-full max-w-[560px] rounded-[24px] border border-[#e2e0e6] bg-white shadow-[0px_4px_12px_0px_#00000014] overflow-hidden">
        {step === "3a-email" && (
          <>
            <form onSubmit={handleEmailContinue} noValidate className="flex flex-col items-center gap-[24px] px-[48px] pt-[48px] pb-[32px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/057dd0b102ca9035.png"
                alt="Creators.app"
                className="size-[72px] rounded-[36px] object-cover"
              />
              <div className="flex flex-col gap-[4px] text-center w-full">
                <h1 className="text-[20px] font-semibold leading-[28px] text-[#353241]">
                  Welcome to Creators.app
                </h1>
                <p className="text-[16px] leading-[24px] text-[#5f5f69]">
                  Please sign in or sign up below.
                </p>
              </div>

              <div className="flex flex-col gap-[12px] w-full">
                <div className="flex items-center justify-between w-full">
                  <label htmlFor="auth-email" className="text-[16px] font-semibold leading-[24px] text-[#353241]">
                    Email
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStep("3a-phone");
                    }}
                    className="flex items-center gap-[6px] text-[16px] font-semibold leading-[24px] text-[#5f5f69] hover:text-[#18171d] transition-colors cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/a7e3125c979fc470.svg" alt="" className="size-[16px]" />
                    <span>Use Mobile Number</span>
                  </button>
                </div>

                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@email.com"
                  className={`h-[56px] w-full rounded-[8px] border bg-white px-[16px] text-[16px] leading-[24px] text-[#353241] placeholder:text-[#6c6c77] focus:outline-none transition-colors ${
                    error ? "border-[#d94848] ring-1 ring-[#d94848]/20" : "border-[#e2e0e6] focus:border-[#18171d]"
                  }`}
                />
                {error && <p className="text-[13px] font-medium text-[#d94848]">{error}</p>}
              </div>

              <button
                type="submit"
                disabled={loading || !email.trim()}
                className={`h-[48px] w-full rounded-[8px] px-[24px] text-[16px] font-semibold leading-[24px] transition-colors cursor-pointer ${
                  email.trim() && !loading
                    ? isEmailValid
                      ? "bg-[#18171d] text-white hover:bg-[#2b2933]"
                      : "bg-[#18171d]/85 text-white hover:bg-[#18171d]"
                    : "bg-[#e5e5e8] text-[#a6a6ad] cursor-not-allowed"
                }`}
              >
                {loading ? "Checking..." : "Continue with Email"}
              </button>
            </form>

            <div className="h-px w-full bg-[#f0eeeb]" />

            <div className="flex flex-col gap-[12px] px-[48px] pt-[32px] pb-[48px]">
              <button
                type="button"
                onClick={() => handleOAuth("google")}
                className="flex h-[48px] w-full items-center justify-center gap-[10px] rounded-[12px] border border-[#e2e0e6] bg-[#fafaf8] px-[24px] text-[16px] font-semibold text-[#353241] hover:bg-[#f1f0ec] transition-colors cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/e1495bb293c6c734.svg" alt="" className="size-[20px]" />
                <span>Sign in with Google</span>
              </button>
              <button
                type="button"
                onClick={() => handleOAuth("apple")}
                className="flex h-[48px] w-full items-center justify-center gap-[10px] rounded-[12px] border border-[#e2e0e6] bg-[#fafaf8] px-[24px] text-[16px] font-semibold text-[#353241] hover:bg-[#f1f0ec] transition-colors cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/f31d87d70f5bb866.svg" alt="" className="size-[20px]" />
                <span>Sign in with Apple</span>
              </button>
            </div>
          </>
        )}

        {/* 3a Phone (exact match to steps/90/media_0.png) */}
        {step === "3a-phone" && (
          <form onSubmit={handlePhoneContinue} noValidate className="flex flex-col items-center gap-[24px] p-[48px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/057dd0b102ca9035.png"
              alt="Creators.app"
              className="size-[72px] rounded-[36px] object-cover"
            />
            <div className="flex flex-col gap-[4px] text-center w-full">
              <h1 className="text-[20px] font-semibold leading-[28px] text-[#353241]">
                Welcome to Creators.app
              </h1>
              <p className="text-[16px] leading-[24px] text-[#5f5f69]">
                Please sign in or sign up below.
              </p>
            </div>

            <div className="flex flex-col gap-[12px] w-full">
              <div className="flex items-center justify-between w-full">
                <label htmlFor="auth-phone" className="text-[16px] font-semibold leading-[24px] text-[#353241]">
                  Mobile number
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("3a-email");
                  }}
                  className="flex items-center gap-[6px] text-[15px] font-semibold leading-[24px] text-[#5f5f69] hover:text-[#18171d] transition-colors cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/eb78efa7b6c20d94.svg" alt="" className="size-[16px]" />
                  <span>Use Email</span>
                </button>
              </div>

              <div className="flex gap-[10px] w-full">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  aria-label="Country code"
                  className="h-[56px] rounded-[8px] border border-[#e2e0e6] bg-white px-3 text-[15px] font-medium text-[#353241] focus:border-[#18171d] focus:outline-none"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="+91 00000 00000"
                  className={`h-[56px] flex-1 rounded-[8px] border bg-white px-[16px] text-[16px] leading-[24px] text-[#353241] placeholder:text-[#6c6c77] focus:outline-none ${
                    error ? "border-[#d94848]" : "border-[#e2e0e6] focus:border-[#18171d]"
                  }`}
                />
              </div>
              {error && <p className="text-[13px] font-medium text-[#d94848]">{error}</p>}
            </div>

            <button
              type="submit"
              disabled={loading || !phoneNumber.trim()}
              className={`h-[48px] w-full rounded-[8px] px-[24px] text-[16px] font-semibold leading-[24px] transition-colors cursor-pointer ${
                phoneNumber.trim() && !loading
                  ? isPhoneValid
                    ? "bg-[#18171d] text-white hover:bg-[#2b2933]"
                    : "bg-[#18171d]/85 text-white hover:bg-[#18171d]"
                  : "bg-[#e5e5e8] text-[#a6a6ad] cursor-not-allowed"
              }`}
            >
              {loading ? "Sending code..." : "Send Code"}
            </button>
          </form>
        )}

        {step === "3b-existing-password" && (
          <form onSubmit={handleExistingLogin} noValidate className="flex flex-col gap-[24px] p-[48px]">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep("3a-email");
              }}
              className="flex items-center w-fit cursor-pointer hover:opacity-70"
              aria-label="Back"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/7eae4cc3190be443.svg" alt="Back" className="size-[16px]" />
            </button>

            <div className="flex h-[56px] w-full items-center justify-between rounded-[8px] bg-[#f1f0ec] px-[16px]">
              <span className="text-[16px] leading-[24px] text-[#353241] truncate">
                {email}
              </span>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("3a-email");
                }}
                className="text-[16px] font-semibold leading-[24px] text-[#18171d] hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>

            <div className="flex flex-col gap-[4px] w-full">
              <h1 className="text-[18px] font-medium leading-[28px] text-[#353241]">
                Enter your password
              </h1>
              <p className="text-[16px] leading-[24px] text-[#5f5f69]">
                Welcome back! Enter your password to continue.
              </p>
            </div>

            <div className="flex flex-col gap-[8px] w-full">
              <div className="relative flex items-center">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your password"
                  className={`h-[56px] w-full rounded-[8px] border bg-white pl-[16px] pr-[48px] text-[16px] leading-[24px] text-[#353241] placeholder:text-[#6c6c77] focus:outline-none ${
                    error ? "border-[#d94848] ring-1 ring-[#d94848]/20" : "border-[#e2e0e6] focus:border-[#18171d]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-[16px] size-[20px] flex items-center justify-center cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/3eefbd2c0450f52f.svg" alt="" className="size-[20px]" />
                </button>
              </div>
              {error && <p className="text-[13px] font-medium text-[#d94848]">{error}</p>}
              <div className="flex justify-end w-full">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("3b-recovery-1");
                  }}
                  className="text-[16px] font-semibold leading-[24px] text-[#18171d] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !password}
              className={`h-[48px] w-full rounded-[8px] px-[24px] text-[16px] font-semibold leading-[24px] transition-colors cursor-pointer ${
                password && !loading
                  ? "bg-[#18171d] text-white hover:bg-[#2b2933]"
                  : "bg-[#e5e5e8] text-[#a6a6ad] cursor-not-allowed"
              }`}
            >
              {loading ? "Logging in..." : "Log In"}
            </button>
          </form>
        )}

        {step === "3b-recovery-1" && (
          <div className="flex flex-col gap-[24px] p-[48px]">
            <button
              type="button"
              onClick={() => setStep("3b-existing-password")}
              className="flex items-center w-fit cursor-pointer hover:opacity-70"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/7eae4cc3190be443.svg" alt="Back" className="size-[16px]" />
            </button>
            <div className="flex h-[56px] w-full items-center justify-between rounded-[8px] bg-[#f1f0ec] px-[16px]">
              <span className="text-[16px] leading-[24px] text-[#353241] truncate">{email}</span>
              <button
                type="button"
                onClick={() => setStep("3a-email")}
                className="text-[16px] font-semibold leading-[24px] text-[#18171d] hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>
            <div className="flex flex-col gap-[4px]">
              <h1 className="text-[18px] font-medium leading-[28px] text-[#353241]">
                Reset your password
              </h1>
              <p className="text-[16px] leading-[24px] text-[#5f5f69]">
                We&apos;ll send a reset link to the email above.
              </p>
            </div>
            {error && <p className="text-[13px] text-[#d94848]">{error}</p>}
            <button
              type="button"
              onClick={handleSendRecoveryEmail}
              disabled={loading}
              className="h-[48px] w-full rounded-[8px] bg-[#18171d] px-[24px] text-[16px] font-semibold text-white hover:bg-[#2b2933] transition-colors cursor-pointer"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </div>
        )}

        {/* 3b-recovery-2 exact match to steps/94/media_0.png */}
        {step === "3b-recovery-2" && (
          <div className="flex flex-col gap-[24px] p-[48px]">
            <button
              type="button"
              onClick={() => setStep("3b-recovery-1")}
              className="flex items-center w-fit cursor-pointer hover:opacity-70"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/7eae4cc3190be443.svg" alt="Back" className="size-[16px]" />
            </button>
            <div className="flex h-[56px] w-full items-center justify-between rounded-[8px] bg-[#f1f0ec] px-[16px]">
              <span className="text-[16px] leading-[24px] text-[#353241] truncate">{email}</span>
              <button
                type="button"
                onClick={() => setStep("3a-email")}
                className="text-[16px] font-semibold leading-[24px] text-[#18171d] hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>
            <div className="flex flex-col gap-[6px]">
              <h1 className="text-[18px] font-medium leading-[28px] text-[#353241]">
                Check your inbox
              </h1>
              <p className="text-[16px] leading-[24px] text-[#5f5f69]">
                We&apos;ve sent a password reset link to <span className="text-[#353241]">{email}</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep("3b-existing-password")}
              className="h-[48px] w-full rounded-[8px] bg-[#18171d] px-[24px] text-[16px] font-semibold text-white hover:bg-[#2b2933] transition-colors cursor-pointer"
            >
              Back to Log In
            </button>
            <div className="text-[13px] text-[#5f5f69]">
              Didn&apos;t get it?{" "}
              <button
                type="button"
                onClick={async () => {
                  await handleSendRecoveryEmail();
                  setRecoveryResent(true);
                }}
                className="font-semibold text-[#18171d] hover:underline cursor-pointer"
              >
                {recoveryResent ? "Link resent ✓" : "Resend link"}
              </button>
            </div>
          </div>
        )}

        {step === "3c-new-password" && (
          <form onSubmit={handleCreateAccount} noValidate className="flex flex-col gap-[24px] p-[48px]">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep("3a-email");
              }}
              className="flex items-center w-fit cursor-pointer hover:opacity-70"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/7eae4cc3190be443.svg" alt="Back" className="size-[16px]" />
            </button>

            <div className="flex h-[56px] w-full items-center justify-between rounded-[8px] bg-[#f1f0ec] px-[16px]">
              <span className="text-[16px] leading-[24px] text-[#353241] truncate">
                {email}
              </span>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("3a-email");
                }}
                className="text-[16px] font-semibold leading-[24px] text-[#18171d] hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>

            <div className="flex flex-col gap-[4px] w-full">
              <h1 className="text-[18px] font-medium leading-[28px] text-[#353241]">
                Create a password
              </h1>
              <p className="text-[16px] leading-[24px] text-[#5f5f69]">
                You&apos;re creating a new Creators.app account.
              </p>
            </div>

            <div className="flex flex-col gap-[10px] w-full">
              <div className="relative flex items-center">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Create a password"
                  className={`h-[56px] w-full rounded-[8px] border bg-white pl-[16px] pr-[48px] text-[16px] leading-[24px] text-[#353241] placeholder:text-[#6c6c77] focus:outline-none ${
                    error ? "border-[#d94848] ring-1 ring-[#d94848]/20" : "border-[#e2e0e6] focus:border-[#18171d]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-[16px] size-[20px] flex items-center justify-center cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/3eefbd2c0450f52f.svg" alt="" className="size-[20px]" />
                </button>
              </div>
              <p className={`text-[12px] leading-[16px] ${error ? "font-medium text-[#d94848]" : "text-[#6c6c77]"}`}>
                {error || "Use 8+ characters with a mix of letters, numbers & symbols."}
              </p>
              {password.length > 0 && (
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className={hasMinLen ? "text-[#1a9e58] font-medium" : "text-[#8a8a96]"}>
                    {hasMinLen ? "✓" : "○"} 8+ chars
                  </span>
                  <span className={hasLetter ? "text-[#1a9e58] font-medium" : "text-[#8a8a96]"}>
                    {hasLetter ? "✓" : "○"} Letter
                  </span>
                  <span className={hasNumber ? "text-[#1a9e58] font-medium" : "text-[#8a8a96]"}>
                    {hasNumber ? "✓" : "○"} Number
                  </span>
                  <span className={hasSymbol ? "text-[#1a9e58] font-medium" : "text-[#8a8a96]"}>
                    {hasSymbol ? "✓" : "○"} Symbol
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !password}
              className={`h-[48px] w-full rounded-[8px] px-[24px] text-[16px] font-semibold leading-[24px] transition-colors cursor-pointer ${
                password && !loading
                  ? isStrongPassword
                    ? "bg-[#18171d] text-white hover:bg-[#2b2933]"
                    : "bg-[#18171d]/85 text-white hover:bg-[#18171d]"
                  : "bg-[#e5e5e8] text-[#a6a6ad] cursor-not-allowed"
              }`}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>
        )}

        {step === "3e-otp" && (
          <form onSubmit={handleVerifyOtp} noValidate className="flex flex-col gap-[22px] p-[48px]">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfoNote(null);
                  setPhoneOtpPopup(null);
                  setStep(otpMode === "phone" ? "3a-phone" : "3c-new-password");
                }}
                className="flex items-center w-fit cursor-pointer hover:opacity-70"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/7eae4cc3190be443.svg" alt="Back" className="size-[16px]" />
              </button>

              {otpMode === "email-signup" && (
                <button
                  type="button"
                  onClick={() => setEmailPreviewOpen(true)}
                  className="text-[12px] font-semibold text-[#592eff] hover:underline cursor-pointer"
                >
                  Preview Verification Email
                </button>
              )}
            </div>

            <div className="flex flex-col gap-[4px] w-full">
              <h1 className="text-[18px] font-medium leading-[28px] text-[#353241]">
                Enter verification code
              </h1>
              <p className="text-[16px] leading-[24px] text-[#5f5f69]">
                We sent a 6-digit code to{" "}
                <span className="text-[#353241]">
                  {otpMode === "phone" ? fullPhone : email}
                </span>
                .
              </p>
            </div>

            {infoNote && (
              <div className="rounded-[10px] bg-[#f5f6f9] border border-[#e2e0e6] px-3.5 py-2.5 text-[12px] leading-[18px] text-[#353241]">
                {infoNote}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 w-full">
              {otpDigits.map((digit, i) => {
                const isWrongDigit =
                  otpMode === "phone" &&
                  digit.length === 1 &&
                  activePhoneOtp[i] !== undefined &&
                  digit !== activePhoneOtp[i];
                return (
                  <input
                    key={i}
                    ref={(el) => {
                      otpRefs.current[i] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    aria-invalid={Boolean(error || isWrongDigit)}
                    className={`size-[56px] rounded-[8px] border text-center text-[20px] font-semibold focus:outline-none transition-colors ${
                      error || isWrongDigit
                        ? "border-[#d94848] ring-2 ring-[#d94848]/20 bg-[#fff8f8] text-[#d94848]"
                        : "border-[#e2e0e6] bg-white text-[#18171d] focus:border-[#18171d]"
                    }`}
                  />
                );
              })}
            </div>

            {otpMode === "phone" &&
              !error &&
              otpDigits.some(
                (d, i) => d.length === 1 && activePhoneOtp[i] !== undefined && d !== activePhoneOtp[i]
              ) && (
                <p className="text-[12px] font-medium text-[#d94848] -mt-2">
                  Highlighted digit(s) don&apos;t match the verification code.
                </p>
              )}

            {error && <p className="text-[13px] font-medium text-[#d94848] -mt-2">{error}</p>}

            <div className="flex items-center justify-center gap-[4px] text-[12px] leading-[16px]">
              <span className="text-[#5f5f69]">Didn&apos;t get a code?</span>
              {resendSeconds > 0 ? (
                <span className="text-[#353241]">
                  Resend in 00:{String(resendSeconds).padStart(2, "0")}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="font-semibold text-[#18171d] hover:underline cursor-pointer"
                >
                  Resend code
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="submit"
                disabled={loading || !otpDigits.some((d) => d.length > 0)}
                className={`h-[48px] w-full rounded-[8px] px-[24px] text-[16px] font-semibold leading-[24px] transition-colors cursor-pointer ${
                  otpComplete && !loading
                    ? "bg-[#18171d] text-white hover:bg-[#2b2933]"
                    : otpDigits.some((d) => d.length > 0) && !loading
                    ? "bg-[#18171d]/85 text-white"
                    : "bg-[#e5e5e8] text-[#a6a6ad] cursor-not-allowed"
                }`}
              >
                {loading ? "Verifying..." : "Verify"}
              </button>

              {otpMode === "email-signup" && (
                <button
                  type="button"
                  onClick={handleCheckEmailLinkVerified}
                  disabled={loading}
                  className="h-[44px] w-full rounded-[8px] border border-[#e2e0e6] bg-white px-4 text-[14px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
                >
                  I clicked the confirmation link in my email → Continue
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Google/Apple OAuth Setup Helper Modal */}
      {oauthSetupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[480px] rounded-[18px] bg-white p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-[#18171d]">
                Enable {oauthSetupModal === "google" ? "Google" : "Apple"} Sign-In in Supabase
              </h2>
              <button
                type="button"
                onClick={() => setOauthSetupModal(null)}
                className="text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-[13px] leading-[20px] text-[#5f5f69]">
              Your Supabase project currently has{" "}
              <code className="rounded bg-[#f5f6f9] px-1.5 py-0.5 text-[#18171d]">
                {oauthSetupModal}: false
              </code>
              . To enable live {oauthSetupModal === "google" ? "Google" : "Apple"} OAuth:
            </p>
            <ol className="list-decimal pl-5 text-[13px] leading-[20px] text-[#353241] space-y-1.5">
              <li>
                Open Supabase Dashboard → <strong>Authentication → Providers → {oauthSetupModal === "google" ? "Google" : "Apple"}</strong>.
              </li>
              <li>
                Toggle Enable on, paste your OAuth Client ID &amp; Secret, and authorize callback URL:
              </li>
            </ol>
            <div className="rounded-[8px] bg-[#f5f6f9] border border-[#e2e0e6] px-3 py-2 text-[12px] font-mono text-[#18171d] break-all">
              https://wfzxjftcpftdplrscgqz.supabase.co/auth/v1/callback
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOauthSetupModal(null)}
                className="rounded-[10px] border border-[#e2e0e6] px-4 py-2 text-[13px] font-semibold text-[#18171d] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Template Preview Modal */}
      {emailPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[620px] rounded-[18px] bg-white p-5 shadow-2xl flex flex-col gap-3 max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-[#e2e0e6] pb-3">
              <div>
                <h2 className="text-[16px] font-semibold text-[#18171d]">
                  Creators.app Email Template (Supabase &amp; Resend Ready)
                </h2>
                <p className="text-[12px] text-[#5f5f69]">
                  Paste into Supabase → Email Templates to send 6-digit OTPs (`{"{{ .Token }}"}`).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmailPreviewOpen(false)}
                className="text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <iframe
              title="Email Template Preview"
              srcDoc={previewHtml}
              className="h-[460px] w-full rounded-[12px] border border-[#e2e0e6]"
            />
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
