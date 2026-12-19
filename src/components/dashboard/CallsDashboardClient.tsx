"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { CallBooking, CreatorProfile } from "@/lib/types";

interface CallsDashboardClientProps {
  initialProfile: CreatorProfile;
  initialBookings: CallBooking[];
  isDemoMode: boolean;
}

const DECLINE_REASONS = [
  "I’m not available then",
  "Not something I offer",
  "Fully booked this week",
  "Other",
];

export function CallsDashboardClient({
  initialProfile,
  initialBookings,
  isDemoMode,
}: CallsDashboardClientProps) {
  const supabase = createClient();

  const [profile, setProfile] = useState<CreatorProfile>(initialProfile);
  const [bookings, setBookings] = useState<CallBooking[]>(initialBookings);
  const [audience, setAudience] = useState<"fan" | "brand">("fan");
  const [showPastCalls, setShowPastCalls] = useState(false);
  const [showIntro, setShowIntro] = useState(!initialProfile.bookings_setup_completed);

  // Side panel (C23), Decline modal (C36), More menu (C49), Lobby modal (C48/C50)
  const [selectedBooking, setSelectedBooking] = useState<CallBooking | null>(null);
  const [declineTarget, setDeclineTarget] = useState<CallBooking | null>(null);
  const [declineReason, setDeclineReason] = useState(DECLINE_REASONS[0]);
  const [declineNote, setDeclineNote] = useState("");
  const [sendBookingLink, setSendBookingLink] = useState(true);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [lobbyCall, setLobbyCall] = useState<CallBooking | null>(null);
  const [cancelAllOpen, setCancelAllOpen] = useState(false);
  const [cancelAllScope, setCancelAllScope] = useState<"upcoming_all" | "upcoming_audience">("upcoming_all");
  const [cancelAllReason, setCancelAllReason] = useState("Schedule conflict");
  const [cancelAllNote, setCancelAllNote] = useState("");
  const [scheduleBrandOpen, setScheduleBrandOpen] = useState(false);
  const [brandName, setBrandName] = useState("");
  const [brandDateLabel, setBrandDateLabel] = useState("Tue, Oct 13 · 2:00 – 2:30 PM");
  const [brandAmount, setBrandAmount] = useState("10000");
  const [brandNotes, setBrandNotes] = useState("");

  // C32 Undo Nudge & generic feedback (supporting single or bulk undo)
  const [undoToast, setUndoToast] = useState<{
    bookings: CallBooking[];
    message: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  function notify(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  }

  const audienceBookings = useMemo(
    () => bookings.filter((b) => b.audience === audience),
    [bookings, audience]
  );

  const pendingCalls = useMemo(
    () => audienceBookings.filter((b) => b.status === "pending"),
    [audienceBookings]
  );

  const upcomingCalls = useMemo(
    () => audienceBookings.filter((b) => b.status === "upcoming"),
    [audienceBookings]
  );

  const pastCalls = useMemo(
    () =>
      audienceBookings.filter(
        (b) => b.status === "completed" || b.status === "declined" || b.status === "cancelled"
      ),
    [audienceBookings]
  );

  const nextCall = useMemo(
    () =>
      upcomingCalls.find((c) => c.is_next_call) ||
      upcomingCalls[0] ||
      bookings.find((c) => c.status === "upcoming" && c.is_next_call) ||
      null,
    [upcomingCalls, bookings]
  );

  async function persistBookingPatch(id: string, patch: Partial<CallBooking>) {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    if (!isDemoMode) {
      await supabase.from("call_bookings").update(patch).eq("id", id);
    }
  }

  async function handleAccept(booking: CallBooking) {
    await persistBookingPatch(booking.id, {
      status: "upcoming",
      respond_deadline_label: null,
    });
    if (selectedBooking?.id === booking.id) {
      setSelectedBooking({ ...booking, status: "upcoming", respond_deadline_label: null });
    }
    notify(`Accepted call with ${booking.requester_name}`);
  }

  async function handleConfirmDecline() {
    if (!declineTarget) return;
    const prevSnapshot = { ...declineTarget };
    const targetId = declineTarget.id;

    await persistBookingPatch(targetId, {
      status: "declined",
      decline_reason: declineReason,
      decline_note: declineNote || null,
      send_booking_link: sendBookingLink,
    });

    setDeclineTarget(null);
    setSelectedBooking(null);
    setDeclineNote("");
    const firstName = prevSnapshot.requester_name.split(" ")[0];
    setUndoToast({
      bookings: [prevSnapshot],
      message: `Request declined · ${firstName} is refunded ₹${prevSnapshot.price_inr.toLocaleString("en-IN")}`,
    });
    setTimeout(() => {
      setUndoToast((cur) =>
        cur?.bookings.some((x) => x.id === targetId) ? null : cur
      );
    }, 6000);
  }

  async function handleUndoDecline() {
    if (!undoToast) return;
    const restored = undoToast.bookings;
    for (const b of restored) {
      await persistBookingPatch(b.id, {
        status: b.status,
        decline_reason: null,
        decline_note: null,
      });
    }
    setUndoToast(null);
    notify(
      restored.length === 1
        ? `Restored ${restored[0].requester_name}'s call`
        : `Restored ${restored.length} calls`
    );
  }

  async function handleCancelAllUpcoming() {
    const targets = bookings.filter((b) =>
      cancelAllScope === "upcoming_all"
        ? b.status === "upcoming"
        : b.status === "upcoming" && b.audience === audience
    );
    if (targets.length === 0) {
      setCancelAllOpen(false);
      return;
    }

    const snapshots = targets.map((t) => ({ ...t }));
    const targetIds = new Set(targets.map((t) => t.id));
    const combinedNote = [cancelAllReason, cancelAllNote.trim()].filter(Boolean).join(" — ");
    setBookings((prev) =>
      prev.map((b) =>
        targetIds.has(b.id)
          ? { ...b, status: "cancelled", decline_note: combinedNote || null }
          : b
      )
    );

    if (!isDemoMode) {
      await supabase
        .from("call_bookings")
        .update({ status: "cancelled", decline_note: combinedNote || null })
        .in("id", Array.from(targetIds));
    }

    setCancelAllOpen(false);
    setCancelAllNote("");
    const totalRefund = snapshots.reduce((s, b) => s + b.price_inr, 0);
    setUndoToast({
      bookings: snapshots,
      message: `Cancelled ${snapshots.length} upcoming call${snapshots.length === 1 ? "" : "s"} · ₹${totalRefund.toLocaleString("en-IN")} refunded`,
    });
    setTimeout(() => {
      setUndoToast((cur) =>
        cur?.bookings.length === snapshots.length ? null : cur
      );
    }, 6500);
  }

  async function handleCancelCall(booking: CallBooking) {
    setOpenMenuId(null);
    await persistBookingPatch(booking.id, { status: "cancelled" });
    if (selectedBooking?.id === booking.id) {
      setSelectedBooking(null);
    }
    notify(`Cancelled call with ${booking.requester_name}`);
  }

  async function handleCycleJoinWindow(booking: CallBooking) {
    const nextState: CallBooking["join_state"] =
      booking.join_state === "locked"
        ? "open_lobby"
        : booking.join_state === "open_lobby"
        ? "live"
        : "locked";
    const nextLabel =
      nextState === "open_lobby"
        ? "Starts in 8 min"
        : nextState === "live"
        ? "Live · started 2 min ago"
        : "Starts in 2h 15m";
    await persistBookingPatch(booking.id, {
      join_state: nextState,
      join_countdown_label: nextLabel,
    });
  }

  async function handleToggleAiAgent() {
    const next = !profile.ai_agent_enabled;
    setProfile((p) => ({ ...p, ai_agent_enabled: next }));
    if (!isDemoMode) {
      await supabase
        .from("creator_profiles")
        .update({ ai_agent_enabled: next })
        .eq("id", profile.id);
    }
    notify(next ? "AI brand screening agent enabled" : "AI brand screening agent paused");
  }

  async function handleCreateBrandCall(e: React.FormEvent) {
    e.preventDefault();
    if (!brandName.trim()) return;
    const amt = Number(brandAmount) || 5000;

    const payload = {
      creator_id: profile.id,
      audience: "brand" as const,
      requester_name: brandName.trim(),
      requester_handle: `@${brandName.toLowerCase().replace(/[^a-z0-9]/g, "")} · Brand Partner`,
      requester_avatar_url: "/assets/6fa781b30032efd7.png",
      requester_badge: "Enterprise",
      call_type: "video" as const,
      duration_min: 30,
      price_inr: amt,
      scheduled_date: "2026-10-13",
      scheduled_label: brandDateLabel,
      time_range: "2:00 – 2:30 PM",
      status: "upcoming" as const,
      message: brandNotes.trim() || "Brand campaign alignment call.",
      send_booking_link: true,
      is_next_call: false,
      join_state: "locked" as const,
      join_countdown_label: null,
      ai_summary: `Manual brand brief · Budget ₹${amt.toLocaleString("en-IN")}`,
    };

    if (!isDemoMode) {
      const { data } = await supabase
        .from("call_bookings")
        .insert(payload)
        .select("*")
        .single();
      if (data) {
        setBookings((prev) => [data as CallBooking, ...prev]);
      }
    } else {
      setBookings((prev) => [
        { ...payload, id: `local-${Date.now()}`, respond_deadline_label: null, slot_conflict_note: null, decline_reason: null, decline_note: null },
        ...prev,
      ]);
    }

    setScheduleBrandOpen(false);
    setAudience("brand");
    setBrandName("");
    setBrandNotes("");
    notify("Brand call scheduled");
  }

  async function completeIntroSetup() {
    setShowIntro(false);
    setProfile((p) => ({ ...p, bookings_setup_completed: true }));
    if (!isDemoMode) {
      await supabase
        .from("creator_profiles")
        .update({ bookings_setup_completed: true })
        .eq("id", profile.id);
    }
  }

  const statCards = [
    { label: "Total live streams", value: "1,000", delta: "+12" },
    { label: "Total video calls", value: "1,000", delta: "+12" },
    { label: "Total audio calls", value: "1,000", delta: "+12" },
    { label: "Total bookings", value: "1,000", delta: "+12" },
  ];

  return (
    <>
      <div className="mx-auto max-w-[1180px] px-8 py-8 flex flex-col gap-6">
        {/* Header Row (Figma 3:3926) */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">
              Bookings
            </h1>
            <p className="mt-0.5 text-[14px] text-[#5f5f69]">
              Manage 1:1 call requests from fans and brands, and your upcoming calls.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {audience === "brand" && (
              <button
                type="button"
                onClick={() => setScheduleBrandOpen(true)}
                className="flex items-center gap-2 rounded-[10px] bg-[#18171d] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/010fb3bdfc3182c1.svg" alt="" className="size-4" />
                <span>Schedule a brand call</span>
              </button>
            )}
            <Link
              href="/bookings/availability"
              className="flex items-center gap-2 rounded-[10px] border border-[#e2e0e6] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#18171d] hover:bg-[#fafaf8]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/d9ef20fe55528099.svg" alt="" className="size-4" />
              <span>Manage availability &amp; Pricing</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowIntro((v) => !v)}
              className="rounded-[10px] px-2.5 py-2 text-[12px] font-medium text-[#8a8a96] hover:text-[#18171d] cursor-pointer"
            >
              {showIntro ? "Back to dashboard" : "Setup guide"}
            </button>
          </div>
        </header>

        {/* C0 (alt) First-time Intro View */}
        {showIntro ? (
          <div className="flex flex-col gap-6">
            <div className="relative overflow-hidden rounded-[20px] bg-[#18171d] p-9 text-white flex flex-col lg:flex-row items-center justify-between gap-8">
              <div className="max-w-[540px] flex flex-col gap-4 z-10">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#2e2d34] px-3 py-1 text-[11px] font-semibold text-[#c8c7d0]">
                  Calls &amp; Collab Screening
                </span>
                <h2 className="text-[32px] font-bold leading-[1.15] tracking-[-0.02em]">
                  Turn 1:1 conversations into predictable income.
                </h2>
                <p className="text-[15px] leading-[24px] text-[#c8c7d0]">
                  Fans book paid video or voice calls with you. Brands book calls to talk collabs. You set the hours and prices — and approve every request.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={completeIntroSetup}
                    className="flex items-center gap-2 rounded-[12px] bg-white px-[22px] py-[13px] text-[15px] font-semibold text-[#18171d] hover:bg-[#f1f0ec] cursor-pointer"
                  >
                    <span>Set up bookings</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/f34845e9e62376b2.svg" alt="" className="size-4" />
                  </button>
                  <span className="text-[13px] text-[#9695a0]">
                    Takes about 3 minutes. Nothing goes live until you share your link.
                  </span>
                </div>
              </div>

              {/* Floating Preview Card matching Figma 3:6465 */}
              <div className="relative flex h-[230px] w-[320px] shrink-0 items-center justify-center">
                <div className="rotate-3 w-[260px] rounded-[14px] bg-white p-4 text-[#18171d] shadow-[0_12px_28px_rgba(0,0,0,0.4)] flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <div className="flex size-6 items-center justify-center rounded-full bg-[#f5f6f9] text-[10px] font-semibold text-[#353241]">
                      P
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold">Priya Sharma</p>
                      <p className="text-[11px] text-[#5f5f69]">Video · 30 min · Thu 4:00 PM</p>
                    </div>
                    <span className="text-[13px] font-semibold">₹1,500</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="flex-1 rounded-[10px] border border-[#e2e0e6] py-2 text-center text-[12px] font-semibold">
                      Decline
                    </span>
                    <span className="flex-1 rounded-[10px] bg-[#18171d] py-2 text-center text-[12px] font-semibold text-white">
                      Accept
                    </span>
                  </div>
                </div>

                <div className="absolute -bottom-1 right-2 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#18171d] shadow-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/ab46351387f3efb8.svg" alt="" className="size-3.5" />
                  <span>Nike wants a collab call</span>
                </div>
              </div>
            </div>

            {/* Get Started 2 Steps Card */}
            <div className="overflow-hidden rounded-[20px] border border-[#e2e0e6] bg-white">
              <div className="flex items-center justify-between border-b border-[#e2e0e6] px-7 py-4">
                <p className="text-[12px] font-semibold tracking-[1.4px] text-[#5f5f69]">
                  GET STARTED · 2 STEPS
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    <span className={`h-1 w-7 rounded-full ${profile.bookings_setup_completed ? "bg-[#18171d]" : "bg-[#e2e0e6]"}`} />
                    <span className={`h-1 w-7 rounded-full ${profile.ai_agent_enabled ? "bg-[#18171d]" : "bg-[#e2e0e6]"}`} />
                  </div>
                  <span className="text-[12px] font-medium text-[#5f5f69]">
                    {(profile.bookings_setup_completed ? 1 : 0) + (profile.ai_agent_enabled ? 1 : 0)} of 2 done
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#e2e0e6]">
                <div className="p-7 flex flex-col gap-3">
                  <span className="flex size-[30px] items-center justify-center rounded-[8px] bg-[#f5f6f9] text-[13px] font-semibold text-[#353241]">
                    1
                  </span>
                  <h3 className="text-[17px] font-semibold text-[#18171d]">
                    Set your hours &amp; prices
                  </h3>
                  <p className="text-[14px] leading-[21px] text-[#5f5f69]">
                    Pick when people can book you and what each call costs — all on one page.
                  </p>
                  <div className="pt-2">
                    <Link
                      href="/bookings/availability"
                      className="inline-flex items-center gap-2 rounded-[10px] bg-[#18171d] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2b2933]"
                    >
                      <span>Set hours &amp; prices</span>
                    </Link>
                  </div>
                </div>

                <div className="p-7 flex flex-col gap-3">
                  <span className="flex size-[30px] items-center justify-center rounded-[8px] bg-[#f5f6f9] text-[13px] font-semibold text-[#353241]">
                    2
                  </span>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[17px] font-semibold text-[#18171d]">
                      Let AI take brand calls
                    </h3>
                    <span className="rounded-full bg-[#f5f6f9] px-2.5 py-0.5 text-[11px] font-medium text-[#353241]">
                      Optional
                    </span>
                  </div>
                  <p className="text-[14px] leading-[21px] text-[#5f5f69]">
                    Your AI agent talks in your voice, finds out budget and timeline, and sends you a summary.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleToggleAiAgent}
                      className={`rounded-[10px] border px-4 py-2 text-[13px] font-semibold cursor-pointer ${
                        profile.ai_agent_enabled
                          ? "border-[#1a9e58] bg-[#eaf7ef] text-[#1a9e58]"
                          : "border-[#e2e0e6] bg-white text-[#18171d] hover:bg-[#fafaf8]"
                      }`}
                    >
                      {profile.ai_agent_enabled ? "AI agent enabled ✓" : "Enable AI screening"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* 4 Stat Cards Row (Figma 3:9656) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 border-b border-[#ededed] pb-6">
              {statCards.map((st) => (
                <div
                  key={st.label}
                  className="rounded-[7px] border border-[#ededed] bg-white p-2.5 pb-5 flex flex-col gap-4"
                >
                  <div className="rounded-[4px] bg-[#f5f5f5] p-2 flex items-start gap-2">
                    <div className="rounded-[4px] bg-[#e5deeb] p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/assets/f8aeae59153180b2.svg" alt="" className="size-[15px]" />
                    </div>
                    <div>
                      <p className="text-[14px] text-[#757575]">{st.label}</p>
                      <p className="text-[18px] font-semibold text-black">{st.value}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 px-1 text-[14px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/404ad4c612aa8d6f.svg" alt="" className="size-4" />
                    <span className="font-medium text-[#393]">{st.delta}</span>
                    <span className="text-[#929292]">from last week</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Body Split: Left Column (Main Queue) + Right Column (Next Call, AI, Booking Link) */}
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
              {/* Left Column */}
              <div className="flex flex-col gap-6 min-w-0">
                {/* Toggle Row */}
                <div className="flex items-center justify-between gap-4">
                  <div className="inline-flex rounded-[10px] border border-[#e2e0e6] bg-[#f5f6f9] p-1">
                    {(
                      [
                        { id: "fan", label: "Fans" },
                        { id: "brand", label: "Brands" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAudience(tab.id)}
                        className={`rounded-[8px] px-4 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                          audience === tab.id
                            ? "bg-white text-[#18171d] shadow-xs"
                            : "text-[#5f5f69] hover:text-[#18171d]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPastCalls((v) => !v)}
                    className="flex items-center gap-1 text-[14px] font-medium text-[#353241] hover:text-[#18171d] cursor-pointer"
                  >
                    <span>{showPastCalls ? "Hide past calls" : "Past calls"}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/bd0f451490da5a13.svg"
                      alt=""
                      className={`size-3 transition-transform ${showPastCalls ? "rotate-90" : ""}`}
                    />
                  </button>
                </div>

                {/* NEEDS YOUR RESPONSE */}
                <section className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-[11px] font-semibold tracking-[0.6px] text-[#5f5f69]">
                        NEEDS YOUR RESPONSE
                      </h2>
                      <span className="rounded-full bg-[#f5f6f9] px-2 py-0.5 text-[11px] font-semibold text-[#18171d]">
                        {pendingCalls.length}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#8a8a96]">
                      Unanswered requests expire after 48h, or 2h before the call
                    </p>
                  </div>

                  {pendingCalls.length === 0 ? (
                    <div className="rounded-[14px] border border-[#e2e0e6] p-6 text-center text-[14px] text-[#5f5f69]">
                      No pending {audience} requests right now.
                    </div>
                  ) : (
                    pendingCalls.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-[14px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-3.5"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={req.requester_avatar_url || "/assets/c4369bb3ffe14037.png"}
                              alt={req.requester_name}
                              className="size-7 rounded-full object-cover shrink-0 mt-0.5"
                            />
                            <div className="flex flex-col gap-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[15px] font-semibold text-[#18171d]">
                                  {req.requester_name}
                                </span>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f0eeeb] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#353241]">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={
                                      req.call_type === "video"
                                        ? "/assets/f160e6e1fc08a2ed.svg"
                                        : "/assets/64b7959ed85978b5.svg"
                                    }
                                    alt=""
                                    className="size-3"
                                  />
                                  {req.call_type === "video" ? "Video" : "Voice"} · {req.duration_min} min
                                </span>
                              </div>
                              <p className="text-[13px] text-[#5f5f69] truncate">
                                {req.requester_handle}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span className="text-[15px] font-semibold text-[#18171d]">
                              ₹{req.price_inr.toLocaleString("en-IN")}
                            </span>
                            {req.respond_deadline_label && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff4e5] px-2.5 py-0.5 text-[11px] font-medium text-[#b06810]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src="/assets/661053a215935183.svg" alt="" className="size-3" />
                                {req.respond_deadline_label}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#353241]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/assets/b092730c0e71cf32.svg" alt="" className="size-3.5" />
                            <span>{req.scheduled_label}</span>
                          </div>

                          {req.slot_conflict_note && (
                            <div className="inline-flex w-fit items-center gap-1.5 rounded-[6px] bg-[#f5f6f9] px-2 py-1 text-[11px] font-medium text-[#353241]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src="/assets/3ae5cfef48ac0a11.svg" alt="" className="size-3" />
                              <span>{req.slot_conflict_note}</span>
                            </div>
                          )}

                          {req.ai_summary && (
                            <div className="inline-flex w-fit items-center gap-1.5 rounded-[6px] bg-[#f5f6f9] px-2.5 py-1 text-[12px] text-[#353241]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src="/assets/0a6f956d6cf6bbc4.svg" alt="" className="size-3.5" />
                              <span>{req.ai_summary}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(req)}
                            className="flex items-center gap-1 text-[13px] font-medium text-[#353241] hover:text-[#18171d] cursor-pointer"
                          >
                            <span>View details</span>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/assets/bd0f451490da5a13.svg" alt="" className="size-3" />
                          </button>

                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setDeclineTarget(req);
                                setDeclineReason(DECLINE_REASONS[0]);
                                setDeclineNote("");
                                setSendBookingLink(true);
                              }}
                              className="rounded-[10px] border border-[#e2e0e6] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAccept(req)}
                              className="rounded-[10px] bg-[#18171d] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
                            >
                              Accept
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </section>

                {/* UPCOMING */}
                <section className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[11px] font-semibold tracking-[0.6px] text-[#5f5f69]">
                      UPCOMING
                    </h2>
                    <span className="rounded-full bg-[#f5f6f9] px-2 py-0.5 text-[11px] font-semibold text-[#18171d]">
                      {upcomingCalls.length}
                    </span>
                  </div>

                  <div className="overflow-visible rounded-[14px] border border-[#e2e0e6] bg-white divide-y divide-[#e2e0e6]">
                    {upcomingCalls.length === 0 ? (
                      <div className="p-6 text-center text-[14px] text-[#5f5f69]">
                        No upcoming {audience} calls scheduled.
                      </div>
                    ) : (
                      upcomingCalls.map((call, idx) => {
                        const isToday = idx === 0 && call.scheduled_label.toLowerCase().includes("today");
                        const dayHeader = isToday
                          ? "TODAY"
                          : call.scheduled_label.split(",")[0]?.toUpperCase().slice(0, 3) || "OCT";
                        const dayNum = call.scheduled_date.split("-")[2]?.replace(/^0/, "") || String(5 + idx * 2);

                        return (
                          <div
                            key={call.id}
                            className="relative flex flex-wrap items-center gap-4 px-5 py-4"
                          >
                            <div
                              className={`flex w-[54px] shrink-0 flex-col items-center rounded-[10px] py-2 font-semibold ${
                                isToday
                                  ? "bg-[#18171d] text-white"
                                  : "bg-[#f5f6f9] text-[#18171d]"
                              }`}
                            >
                              <span
                                className={`text-[10px] tracking-[0.5px] ${
                                  isToday ? "text-[#c8c7d0]" : "text-[#8a8a96]"
                                }`}
                              >
                                {dayHeader}
                              </span>
                              <span className="text-[18px]">{dayNum}</span>
                            </div>

                            <div className="flex flex-1 items-start gap-2.5 min-w-[200px]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={call.requester_avatar_url || "/assets/037c74e6c3621c8e.png"}
                                alt={call.requester_name}
                                className="size-7 rounded-full object-cover shrink-0 mt-0.5"
                              />
                              <div className="min-w-0">
                                <p className="text-[14px] font-semibold text-[#18171d]">
                                  {call.requester_name}
                                </p>
                                <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#5f5f69]">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={
                                      call.call_type === "video"
                                        ? "/assets/55e7d4b2b0859de7.svg"
                                        : "/assets/6ab369391b3acac2.svg"
                                    }
                                    alt=""
                                    className="size-3.5"
                                  />
                                  <span className="truncate">
                                    {call.time_range} · {call.call_type === "video" ? "Video" : "Voice"} · {call.duration_min} min · ₹
                                    {call.price_inr.toLocaleString("en-IN")}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {isToday && call.join_state === "locked" && (
                                <button
                                  type="button"
                                  onClick={() => handleCycleJoinWindow(call)}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e0e6] bg-white px-3 py-1.5 text-[12px] font-medium text-[#353241] hover:bg-[#fafaf8] cursor-pointer"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src="/assets/10085446225a9c53.svg" alt="" className="size-3" />
                                  <span>{call.join_countdown_label || "Starts in 2h 15m"}</span>
                                </button>
                              )}

                              {call.join_state === "open_lobby" && (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleCycleJoinWindow(call)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#fff4e5] px-2.5 py-1 text-[12px] font-medium text-[#b06810] cursor-pointer"
                                  >
                                    Starts in 8 min
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setLobbyCall(call)}
                                    className="rounded-[10px] bg-[#18171d] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
                                  >
                                    Join
                                  </button>
                                </div>
                              )}

                              {call.join_state === "live" && (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleCycleJoinWindow(call)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#ffecec] px-2.5 py-1 text-[12px] font-semibold text-[#d94848] cursor-pointer"
                                  >
                                    <span className="size-2 rounded-full bg-[#d94848]" />
                                    Live · started 2 min ago
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setLobbyCall(call)}
                                    className="rounded-[10px] bg-[#1a9e58] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 cursor-pointer"
                                  >
                                    Join
                                  </button>
                                </div>
                              )}

                              {(!isToday || call.join_state === "locked") && !isToday && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedBooking(call)}
                                  className="rounded-[10px] border border-[#e2e0e6] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
                                >
                                  Details
                                </button>
                              )}

                              {/* More menu (C49) */}
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenMenuId((cur) => (cur === call.id ? null : call.id))
                                  }
                                  className="flex size-[34px] items-center justify-center rounded-[8px] text-[16px] font-bold text-[#353241] hover:bg-[#f5f6f9] cursor-pointer"
                                  aria-label="More options"
                                >
                                  ⋯
                                </button>

                                {openMenuId === call.id && (
                                  <div className="absolute right-0 top-[38px] z-30 w-[200px] rounded-[12px] border border-[#e2e0e6] bg-white p-1.5 shadow-lg">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setSelectedBooking(call);
                                      }}
                                      className="w-full rounded-[8px] px-3 py-2 text-left text-[13px] font-medium text-[#18171d] hover:bg-[#f5f6f9] cursor-pointer"
                                    >
                                      View details
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleCancelCall(call)}
                                      className="w-full rounded-[8px] px-3 py-2 text-left text-[13px] font-medium text-[#d94848] hover:bg-[#ffefef] cursor-pointer"
                                    >
                                      Cancel call
                                    </button>
                                    <div className="my-1 h-px bg-[#f0eeeb]" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setCancelAllScope("upcoming_all");
                                        setCancelAllOpen(true);
                                      }}
                                      className="w-full rounded-[8px] px-3 py-2 text-left text-[13px] font-medium text-[#d94848] hover:bg-[#ffefef] cursor-pointer"
                                    >
                                      Cancel all upcoming calls
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>

                {/* Universal Cancel all upcoming calls button centered directly below UPCOMING card */}
                {bookings.some((b) => b.status === "upcoming") && (
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCancelAllScope("upcoming_all");
                        setCancelAllOpen(true);
                      }}
                      className="flex h-[48px] items-center justify-center rounded-[12px] bg-[#ef4444] px-7 text-[15px] font-medium text-white shadow-[0_6px_16px_rgba(239,68,68,0.22)] hover:bg-[#dc2626] transition-colors cursor-pointer"
                    >
                      Cancel all upcoming calls
                    </button>
                  </div>
                )}

                {/* Past calls expandable list */}
                {showPastCalls && (
                  <section className="flex flex-col gap-3">
                    <h2 className="text-[11px] font-semibold tracking-[0.6px] text-[#5f5f69]">
                      PAST &amp; ARCHIVED ({pastCalls.length})
                    </h2>
                    <div className="rounded-[14px] border border-[#e2e0e6] bg-[#fafaf8] divide-y divide-[#e2e0e6]">
                      {pastCalls.length === 0 ? (
                        <p className="p-5 text-[13px] text-[#5f5f69]">No past calls yet.</p>
                      ) : (
                        pastCalls.map((c) => (
                          <div key={c.id} className="flex items-center justify-between px-5 py-3.5 text-[13px]">
                            <div>
                              <span className="font-semibold text-[#18171d]">{c.requester_name}</span>
                              <span className="ml-2 text-[#5f5f69]">{c.scheduled_label}</span>
                            </div>
                            <span className="rounded-full border border-[#e2e0e6] bg-white px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#5f5f69]">
                              {c.status}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                )}
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-4">
                {/* Next Call Dark Card (Figma 3:4071) */}
                {nextCall && (
                  <div className="rounded-[14px] bg-[#18171d] p-5 text-white flex flex-col gap-3.5">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#2e2d34] px-2.5 py-1 text-[11px] font-medium text-[#c8c7d0]">
                        Next call
                      </span>
                      <span className="text-[12px] font-medium text-[#c8c7d0]">
                        {nextCall.join_state === "live"
                          ? "Live now"
                          : nextCall.join_state === "open_lobby"
                          ? "in 8 min"
                          : "in 2h 15m"}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex size-[40px] items-center justify-center rounded-full bg-[#2e2d34] text-[15px] font-semibold">
                        {nextCall.requester_name[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold">
                          {nextCall.requester_name}
                        </p>
                        <p className="truncate text-[12px] text-[#c8c7d0]">
                          {nextCall.scheduled_label} · {nextCall.call_type === "video" ? "Video" : "Voice"} · {nextCall.duration_min} min
                        </p>
                      </div>
                    </div>

                    {nextCall.join_state === "locked" ? (
                      <button
                        type="button"
                        onClick={() => handleCycleJoinWindow(nextCall)}
                        className="flex w-full items-center justify-center rounded-[10px] bg-[#2e2d34] px-3.5 py-2.5 text-[13px] font-semibold text-[#c8c7d0] hover:text-white cursor-pointer"
                      >
                        Opens at 3:50 PM
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setLobbyCall(nextCall)}
                        className="flex w-full items-center justify-center rounded-[10px] bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#18171d] hover:bg-[#f1f0ec] cursor-pointer"
                      >
                        {nextCall.join_state === "live" ? "Join call now" : "Open call lobby"}
                      </button>
                    )}

                    <p className="text-[11px] text-[#8a8a96]">
                      You can join 10 minutes before the call.
                    </p>
                  </div>
                )}

                {/* AI Banner (Figma 3:4086) */}
                <div className="rounded-[12px] border border-[#e2e0e6] bg-white px-4 py-3 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/0a6f956d6cf6bbc4.svg" alt="" className="size-4 shrink-0" />
                  <p className="flex-1 text-[13px] font-medium text-[#18171d]">
                    Your AI agent spoke with 2 brands — Zomato and Lenskart
                  </p>
                  <button
                    type="button"
                    onClick={() => setAudience("brand")}
                    className="flex items-center gap-1 text-[13px] font-semibold text-[#18171d] hover:underline shrink-0 cursor-pointer"
                  >
                    <span>View all</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/bd0f451490da5a13.svg" alt="" className="size-3" />
                  </button>
                </div>

                {/* Your booking link Card (Figma 3:4886) */}
                <div className="rounded-[14px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-3">
                  <h3 className="text-[14px] font-semibold text-[#18171d]">
                    Your booking link
                  </h3>
                  <p className="text-[12px] leading-[17px] text-[#5f5f69]">
                    One link for everyone — bio, stories, emails, media kit. Fans and brands book from the same hours and tell us who they are when booking.
                  </p>
                  <div className="flex items-center gap-2 rounded-[10px] bg-[#f5f6f9] pl-3 pr-1.5 py-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/29956343e5def63c.svg" alt="" className="size-3.5 shrink-0" />
                    <span className="flex-1 truncate text-[13px] font-medium text-[#18171d]">
                      creators.app/book/{profile.username}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          navigator.clipboard?.writeText(`${window.location.origin}/book/${profile.username}`);
                        }
                        notify("Booking link copied");
                      }}
                      className="rounded-[10px] border border-[#e2e0e6] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                  <Link
                    href={`/book/${profile.username}`}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#353241] hover:text-[#18171d]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/f34845e9e62376b2.svg" alt="" className="size-3" />
                    <span>Preview booking page</span>
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* C23 View Details Side Panel (460px slide-over) */}
      {selectedBooking && (
        <div className="fixed inset-0 z-40 flex justify-end bg-[#18171d]/35">
          <div className="flex h-full w-full max-w-[460px] flex-col bg-white p-7 shadow-2xl overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#e2e0e6] pb-5">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedBooking.requester_avatar_url || "/assets/c4369bb3ffe14037.png"}
                  alt={selectedBooking.requester_name}
                  className="size-11 rounded-full object-cover"
                />
                <div>
                  <h2 className="text-[18px] font-semibold text-[#18171d]">
                    {selectedBooking.requester_name}
                  </h2>
                  <p className="text-[13px] text-[#5f5f69]">
                    {selectedBooking.requester_handle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="text-[16px] text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 py-6 flex flex-col gap-5">
              <div className="flex items-start gap-3">
                <div className="flex size-8 items-center justify-center rounded-[8px] bg-[#f5f6f9]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/6f29047fa61c9e21.svg" alt="" className="size-4" />
                </div>
                <div>
                  <p className="text-[12px] text-[#5f5f69]">When</p>
                  <p className="text-[14px] font-semibold text-[#18171d]">
                    {selectedBooking.scheduled_label}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex size-8 items-center justify-center rounded-[8px] bg-[#f5f6f9]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/80bae5adbf1de06e.svg" alt="" className="size-4" />
                </div>
                <div>
                  <p className="text-[12px] text-[#5f5f69]">Session</p>
                  <p className="text-[14px] font-semibold text-[#18171d]">
                    {selectedBooking.call_type === "video" ? "Video call" : "Voice call"} · {selectedBooking.duration_min} min
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex size-8 items-center justify-center rounded-[8px] bg-[#f5f6f9]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/assets/d04494bd9996b40f.svg" alt="" className="size-4" />
                </div>
                <div>
                  <p className="text-[12px] text-[#5f5f69]">Payment</p>
                  <p className="text-[14px] font-semibold text-[#18171d]">
                    ₹{selectedBooking.price_inr.toLocaleString("en-IN")} paid
                  </p>
                  <p className="mt-0.5 text-[12px] leading-[17px] text-[#8a8a96]">
                    Held safely until you accept. Refunded to {selectedBooking.requester_name.split(" ")[0]} automatically if you decline.
                  </p>
                </div>
              </div>

              <div className="rounded-[12px] bg-[#f5f6f9] px-4 py-3.5 flex flex-col gap-1.5">
                <p className="text-[12px] font-semibold text-[#5f5f69]">
                  Message from {selectedBooking.requester_name.split(" ")[0]}
                </p>
                <p className="text-[14px] leading-[21px] text-[#353241]">
                  “{selectedBooking.message}”
                </p>
              </div>
            </div>

            <div className="border-t border-[#e2e0e6] pt-4 flex items-center justify-end gap-2.5">
              {selectedBooking.status === "pending" ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setDeclineTarget(selectedBooking);
                      setDeclineReason(DECLINE_REASONS[0]);
                    }}
                    className="rounded-[10px] border border-[#d94848] bg-white px-[18px] py-[11px] text-[14px] font-semibold text-[#d94848] hover:bg-[#ffefef] cursor-pointer"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAccept(selectedBooking)}
                    className="rounded-[10px] bg-[#18171d] px-[18px] py-[11px] text-[14px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
                  >
                    Accept
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => handleCancelCall(selectedBooking)}
                  className="rounded-[10px] border border-[#d94848] bg-white px-[18px] py-[11px] text-[14px] font-semibold text-[#d94848] hover:bg-[#ffefef] cursor-pointer"
                >
                  Cancel call
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* C36 Decline Request Modal (Figma 3:4898) */}
      {declineTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18171d]/45 p-4">
          <div className="w-full max-w-[560px] rounded-[18px] bg-white p-[28px] shadow-[0px_8px_24px_rgba(0,0,0,0.2)] flex flex-col gap-[18px]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[19px] font-semibold text-[#18171d]">
                  Decline {declineTarget.requester_name.split(" ")[0]}’s request?
                </h3>
                <p className="text-[13px] text-[#5f5f69]">
                  {declineTarget.scheduled_label} · {declineTarget.call_type === "video" ? "Video" : "Voice"} · {declineTarget.duration_min} min · ₹{declineTarget.price_inr.toLocaleString("en-IN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeclineTarget(null)}
                className="text-[15px] text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-[13px] font-semibold text-[#353241]">Reason</p>
              <div className="flex flex-wrap gap-2">
                {DECLINE_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setDeclineReason(r)}
                    className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                      declineReason === r
                        ? "bg-[#18171d] text-white"
                        : "border border-[#e2e0e6] bg-white text-[#353241] hover:bg-[#fafaf8]"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-[13px]">
                <span className="font-semibold text-[#353241]">
                  Message for {declineTarget.requester_name.split(" ")[0]}
                </span>
                <span className="text-[#8a8a96]">(optional)</span>
              </div>
              <p className="text-[12px] text-[#5f5f69]">
                {declineTarget.requester_name.split(" ")[0]} will see this. A short note on why helps.
              </p>
              <div className="rounded-[10px] border-[1.5px] border-[#18171d] px-3.5 py-2.5">
                <textarea
                  rows={2}
                  maxLength={300}
                  value={declineNote}
                  onChange={(e) => setDeclineNote(e.target.value)}
                  placeholder={`e.g. “So sorry ${declineTarget.requester_name.split(" ")[0]}, I’m travelling that day — would love to chat another time!”`}
                  className="w-full resize-none text-[14px] text-[#18171d] placeholder:text-[#a09fa8] focus:outline-none"
                />
                <div className="text-right text-[11px] text-[#8a8a96]">
                  {declineNote.length} / 300
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={sendBookingLink}
                onChange={(e) => setSendBookingLink(e.target.checked)}
                className="mt-0.5 size-[18px] accent-[#18171d]"
              />
              <div>
                <p className="text-[14px] font-medium text-[#18171d]">
                  Send my booking link so {declineTarget.requester_name.split(" ")[0]} can pick another time
                </p>
                <p className="text-[12px] text-[#5f5f69]">
                  They’ll see your open times for the next 30 days.
                </p>
              </div>
            </label>

            <div className="flex items-center gap-2 rounded-[10px] bg-[#f5f6f9] px-3 py-2.5 text-[12px] text-[#353241]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/d04494bd9996b40f.svg" alt="" className="size-3.5" />
              <span>
                {declineTarget.requester_name.split(" ")[0]} gets ₹{declineTarget.price_inr.toLocaleString("en-IN")} back automatically. The slot opens up for others.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeclineTarget(null)}
                className="rounded-[10px] border border-[#e2e0e6] bg-white px-[18px] py-[11px] text-[14px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDecline}
                className="rounded-[10px] bg-[#d94848] px-[18px] py-[11px] text-[14px] font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                Decline request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Brand Call Modal */}
      {scheduleBrandOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18171d]/45 p-4">
          <form
            onSubmit={handleCreateBrandCall}
            className="w-full max-w-[460px] rounded-[18px] bg-white p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-[#18171d]">
                Schedule a brand call
              </h3>
              <button
                type="button"
                onClick={() => setScheduleBrandOpen(false)}
                className="text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <input
              type="text"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="Brand name (e.g. Nike, Nykaa)"
              className="h-[46px] rounded-[8px] border border-[#e2e0e6] px-3.5 text-[14px] focus:border-[#18171d] focus:outline-none"
            />
            <input
              type="text"
              required
              value={brandDateLabel}
              onChange={(e) => setBrandDateLabel(e.target.value)}
              placeholder="Date & time label"
              className="h-[46px] rounded-[8px] border border-[#e2e0e6] px-3.5 text-[14px] focus:border-[#18171d] focus:outline-none"
            />
            <input
              type="number"
              required
              value={brandAmount}
              onChange={(e) => setBrandAmount(e.target.value)}
              placeholder="Estimated deal / call value (₹)"
              className="h-[46px] rounded-[8px] border border-[#e2e0e6] px-3.5 text-[14px] focus:border-[#18171d] focus:outline-none"
            />
            <textarea
              rows={2}
              value={brandNotes}
              onChange={(e) => setBrandNotes(e.target.value)}
              placeholder="Deliverables or brief summary..."
              className="rounded-[8px] border border-[#e2e0e6] p-3 text-[14px] focus:border-[#18171d] focus:outline-none"
            />
            <button
              type="submit"
              className="h-[44px] rounded-[10px] bg-[#18171d] text-[14px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
            >
              Add to Upcoming Calls
            </button>
          </form>
        </div>
      )}

      {/* Call Lobby Modal (C48 / C50 Join flow) */}
      {lobbyCall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18171d]/60 p-4">
          <div className="w-full max-w-[460px] rounded-[20px] bg-[#18171d] p-7 text-white shadow-2xl flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#2e2d34] px-3 py-1 text-[12px] font-medium text-[#c8c7d0]">
                {lobbyCall.join_state === "live" ? "Live room" : "Call lobby"}
              </span>
              <button
                type="button"
                onClick={() => setLobbyCall(null)}
                className="text-[#8a8a96] hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div>
              <h3 className="text-[20px] font-semibold">{lobbyCall.requester_name}</h3>
              <p className="text-[13px] text-[#c8c7d0]">
                {lobbyCall.scheduled_label} · {lobbyCall.call_type === "video" ? "Video" : "Voice"} · {lobbyCall.duration_min} min
              </p>
            </div>
            <div className="h-[180px] rounded-[14px] bg-[#2e2d34] flex flex-col items-center justify-center gap-2 text-[#c8c7d0]">
              <div className="flex size-12 items-center justify-center rounded-full bg-white/10 text-[18px] font-semibold text-white">
                {profile.first_name[0]}
              </div>
              <p className="text-[13px]">Camera &amp; microphone ready</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setLobbyCall(null);
                notify(`Joined ${lobbyCall.requester_name}'s room`);
              }}
              className="h-[46px] rounded-[10px] bg-[#1a9e58] text-[14px] font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              Join {lobbyCall.call_type === "video" ? "Video" : "Voice"} Room
            </button>
          </div>
        </div>
      )}

      {/* Cancel All Upcoming Calls Modal matching Figma C36/C27 560px anatomy */}
      {cancelAllOpen && (() => {
        const previewTargets = bookings.filter((b) =>
          cancelAllScope === "upcoming_all"
            ? b.status === "upcoming"
            : b.status === "upcoming" && b.audience === audience
        );
        const totalRefundInr = previewTargets.reduce((sum, b) => sum + b.price_inr, 0);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18171d]/45 p-4">
            <div className="w-full max-w-[560px] rounded-[18px] bg-white p-[28px] shadow-2xl flex flex-col gap-[18px]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[19px] font-semibold text-[#18171d]">
                    Cancel upcoming calls?
                  </h3>
                  <p className="mt-1 text-[13px] text-[#5f5f69]">
                    Review the affected calls below before cancelling and refunding.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCancelAllOpen(false)}
                  className="text-[15px] text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCancelAllScope("upcoming_all")}
                  className={`flex-1 rounded-[10px] border py-2.5 px-3 text-[13px] font-semibold cursor-pointer transition-colors ${
                    cancelAllScope === "upcoming_all"
                      ? "border-[#18171d] bg-[#18171d] text-white"
                      : "border-[#e2e0e6] bg-white text-[#353241] hover:bg-[#fafaf8]"
                  }`}
                >
                  All Upcoming ({bookings.filter((b) => b.status === "upcoming").length})
                </button>
                <button
                  type="button"
                  onClick={() => setCancelAllScope("upcoming_audience")}
                  className={`flex-1 rounded-[10px] border py-2.5 px-3 text-[13px] font-semibold cursor-pointer transition-colors ${
                    cancelAllScope === "upcoming_audience"
                      ? "border-[#18171d] bg-[#18171d] text-white"
                      : "border-[#e2e0e6] bg-white text-[#353241] hover:bg-[#fafaf8]"
                  }`}
                >
                  {audience === "fan" ? "Fan" : "Brand"} Calls Only ({upcomingCalls.length})
                </button>
              </div>

              {previewTargets.length > 0 && (
                <div className="rounded-[12px] border border-[#f5d0a9] bg-[#fff4e5] px-4 py-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[13px] font-semibold text-[#9a5400]">
                    <span>
                      {previewTargets.length} call{previewTargets.length === 1 ? "" : "s"} will be cancelled
                    </span>
                    <span>₹{totalRefundInr.toLocaleString("en-IN")} total refund</span>
                  </div>
                  <div className="max-h-[110px] overflow-y-auto space-y-1 text-[12px] text-[#353241]">
                    {previewTargets.map((t) => (
                      <div key={t.id} className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#18171d] truncate">{t.requester_name}</span>
                        <span className="text-[#5f5f69] shrink-0">
                          {t.scheduled_label} · ₹{t.price_inr.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-2 text-[12px] font-semibold text-[#353241]">
                  Reason for cancelling
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    "Schedule conflict",
                    "Travelling",
                    "Personal emergency",
                    "Rescheduling week",
                  ].map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setCancelAllReason(reason)}
                      className={`rounded-[10px] border px-3 py-2 text-left text-[13px] font-medium cursor-pointer transition-colors ${
                        cancelAllReason === reason
                          ? "border-[#18171d] bg-[#f5f6f9] text-[#18171d]"
                          : "border-[#e2e0e6] bg-white text-[#5f5f69] hover:bg-[#fafaf8]"
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-semibold text-[#353241]">
                  Message to callers (optional)
                </label>
                <textarea
                  rows={2}
                  value={cancelAllNote}
                  onChange={(e) => setCancelAllNote(e.target.value)}
                  placeholder="Share a quick note — we’ll include it in their cancellation email."
                  className="rounded-[10px] border border-[#e2e0e6] p-3 text-[13px] text-[#18171d] focus:border-[#18171d] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 rounded-[10px] bg-[#f5f6f9] px-3.5 py-2.5 text-[12px] text-[#5f5f69]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/3ae5cfef48ac0a11.svg" alt="" className="size-3.5 shrink-0" />
                <span>Every caller receives an automatic 100% refund and notification email.</span>
              </div>

              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setCancelAllOpen(false)}
                  className="h-[42px] rounded-[10px] border border-[#e2e0e6] bg-white px-5 text-[14px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
                >
                  Keep calls
                </button>
                <button
                  type="button"
                  disabled={previewTargets.length === 0}
                  onClick={handleCancelAllUpcoming}
                  className="h-[42px] rounded-[10px] bg-[#d94848] px-5 text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  Cancel all calls
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* C32 Emerald Green Figma Undo Nudge */}
      {undoToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 rounded-[12px] bg-[#1a9e58] px-5 py-3 text-[13px] font-medium text-white shadow-[0_10px_28px_rgba(26,158,88,0.35)]">
          <span className="flex items-center gap-2">
            <span className="text-[14px]">✓</span>
            <span>{undoToast.message}</span>
          </span>
          <button
            type="button"
            onClick={handleUndoDecline}
            className="font-semibold underline hover:opacity-85 cursor-pointer"
          >
            Undo
          </button>
        </div>
      )}

      {toastMsg && !undoToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-[12px] bg-[#1a9e58] px-5 py-3 text-[13px] font-medium text-white shadow-[0_10px_28px_rgba(26,158,88,0.35)]">
          <span>✓</span>
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
}
