"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getThemeColor } from "@/lib/theme";
import type {
  AvailabilitySettings,
  CreatorProfile,
  DateOverride,
  DayName,
} from "@/lib/types";

interface PublicBookingClientProps {
  profile: CreatorProfile;
  availability: AvailabilitySettings;
  overrides: DateOverride[];
}

const UPCOMING_DAYS: { date: string; dayName: DayName; label: string }[] = [
  { date: "2026-10-08", dayName: "Thursday", label: "Thu, Oct 8" },
  { date: "2026-10-09", dayName: "Friday", label: "Fri, Oct 9" },
  { date: "2026-10-10", dayName: "Saturday", label: "Sat, Oct 10" },
  { date: "2026-10-12", dayName: "Monday", label: "Mon, Oct 12" },
  { date: "2026-10-13", dayName: "Tuesday", label: "Tue, Oct 13" },
  { date: "2026-10-14", dayName: "Wednesday", label: "Wed, Oct 14" },
  { date: "2026-10-15", dayName: "Thursday", label: "Thu, Oct 15" },
];

export function PublicBookingClient({
  profile,
  availability,
  overrides,
}: PublicBookingClientProps) {
  const supabase = createClient();
  const color = getThemeColor(profile.theme_color);

  const [sessionKind, setSessionKind] = useState<"video" | "voice" | "brand">("video");
  const [selectedDay, setSelectedDay] = useState(UPCOMING_DAYS[0].date);
  const [selectedSlot, setSelectedSlot] = useState("4:00 – 4:30 PM");

  const [requesterName, setRequesterName] = useState("");
  const [requesterHandle, setRequesterHandle] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sessionDetails = useMemo(() => {
    if (sessionKind === "video") {
      return {
        audience: "fan" as const,
        callType: "video" as const,
        durationMin: 30,
        priceInr: availability.video_30_price_inr,
        title: "1:1 Video Call · 30 min",
      };
    }
    if (sessionKind === "voice") {
      return {
        audience: "fan" as const,
        callType: "voice" as const,
        durationMin: 15,
        priceInr: availability.voice_15_price_inr,
        title: "1:1 Voice Call · 15 min",
      };
    }
    return {
      audience: "brand" as const,
      callType: "video" as const,
      durationMin: 30,
      priceInr: availability.brand_30_price_inr,
      title: "Brand Collab Discovery · 30 min",
    };
  }, [sessionKind, availability]);

  const availableDays = useMemo(() => {
    return UPCOMING_DAYS.map((d) => {
      const blocked = overrides.some(
        (ov) => ov.is_unavailable && d.date >= ov.start_date && d.date <= ov.end_date
      );
      const dayConfig = availability.weekly_hours[d.dayName];
      const enabled = Boolean(dayConfig?.enabled) && !blocked;
      return { ...d, enabled, blocked };
    });
  }, [availability, overrides]);

  const slotsForDay = useMemo(() => {
    const info = availableDays.find((d) => d.date === selectedDay);
    if (!info || !info.enabled) return [];
    const rawSlots = availability.weekly_hours[info.dayName]?.slots || [];
    if (rawSlots.length === 0) return [];
    return ["10:30 – 11:00 AM", "11:30 – 12:00 PM", "4:00 – 4:30 PM", "5:00 – 5:30 PM"];
  }, [availableDays, availability, selectedDay]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!requesterName.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const dayObj = UPCOMING_DAYS.find((d) => d.date === selectedDay);
      const scheduledLabel = `${dayObj?.label || selectedDay} · ${selectedSlot}`;

      const { error: insertErr } = await supabase.from("call_bookings").insert({
        creator_id: profile.id,
        audience: sessionDetails.audience,
        requester_name: requesterName.trim(),
        requester_handle: requesterHandle.trim() || "@guest",
        requester_avatar_url: "/assets/c4369bb3ffe14037.png",
        call_type: sessionDetails.callType,
        duration_min: sessionDetails.durationMin,
        price_inr: sessionDetails.priceInr,
        scheduled_date: selectedDay,
        scheduled_label: scheduledLabel,
        time_range: selectedSlot,
        status: "pending",
        respond_deadline_label: "Respond in 48h",
        message: message.trim() || "Looking forward to connecting!",
      });

      if (insertErr) {
        setError(insertErr.message);
        return;
      }

      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#fafaf8] px-4 py-10">
      <div className="mx-auto max-w-[920px] flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <Link
            href={`/${profile.username}`}
            className="text-[14px] font-medium text-[#5f5f69] hover:text-[#18171d]"
          >
            ← Back to {profile.display_name}
          </Link>
          <span className="text-[12px] text-[#8a8a96]">{availability.timezone}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-6 items-start">
          {/* Creator Card */}
          <div className="rounded-[18px] border border-[#e2e0e6] bg-white p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.avatar_url || "/assets/0fe9eb7a14a09cbb.png"}
                alt={profile.display_name}
                className="size-14 rounded-full object-cover border-2"
                style={{ borderColor: color.hex }}
              />
              <div>
                <h1 className="text-[18px] font-bold text-[#18171d]">
                  {profile.display_name}
                </h1>
                <p className="text-[13px] text-[#5f5f69]">@{profile.username}</p>
              </div>
            </div>
            <p className="text-[13px] leading-[1.6] text-[#5f5f69]">{profile.bio}</p>

            <div className="border-t border-[#e2e0e6] pt-4 space-y-2">
              <p className="text-[12px] font-semibold text-[#353241]">Choose session</p>
              {(
                [
                  {
                    id: "video",
                    label: "1:1 Video Call · 30 min",
                    price: availability.video_30_price_inr,
                  },
                  {
                    id: "voice",
                    label: "1:1 Voice Call · 15 min",
                    price: availability.voice_15_price_inr,
                  },
                  {
                    id: "brand",
                    label: "Brand Collab · 30 min",
                    price: availability.brand_30_price_inr,
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSessionKind(opt.id)}
                  className={`flex w-full items-center justify-between rounded-[10px] border px-3.5 py-2.5 text-[13px] font-medium cursor-pointer ${
                    sessionKind === opt.id
                      ? "border-[#18171d] bg-[#f5f6f9] text-[#18171d] font-semibold"
                      : "border-[#e2e0e6] bg-white text-[#5f5f69]"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span>₹{opt.price.toLocaleString("en-IN")}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Booking Form */}
          <div className="rounded-[18px] border border-[#e2e0e6] bg-white p-7">
            {submitted ? (
              <div className="py-10 text-center flex flex-col items-center gap-3">
                <div className="flex size-12 items-center justify-center rounded-full bg-[#eaf7ef] text-[20px] text-[#1a9e58]">
                  ✓
                </div>
                <h2 className="text-[20px] font-bold text-[#18171d]">
                  Request sent to {profile.display_name}!
                </h2>
                <p className="max-w-[380px] text-[14px] text-[#5f5f69]">
                  {sessionDetails.title} on {selectedDay} ({selectedSlot}). Payment is held safely until accepted.
                </p>
                <div className="mt-4 flex gap-3">
                  <Link
                    href="/bookings"
                    className="rounded-[10px] bg-[#18171d] px-5 py-2.5 text-[13px] font-semibold text-white"
                  >
                    View in Bookings Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="rounded-[10px] border border-[#e2e0e6] px-4 py-2.5 text-[13px] font-semibold text-[#18171d] cursor-pointer"
                  >
                    Book another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#18171d]">
                    Select a date &amp; time
                  </h2>
                  <p className="text-[13px] text-[#5f5f69]">
                    {sessionDetails.title} · ₹{sessionDetails.priceInr.toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {availableDays.map((d) => (
                    <button
                      key={d.date}
                      type="button"
                      disabled={!d.enabled}
                      onClick={() => setSelectedDay(d.date)}
                      className={`rounded-[10px] border px-2.5 py-2 text-center text-[12px] font-medium cursor-pointer ${
                        !d.enabled
                          ? "border-[#f0eeeb] bg-[#fafaf8] text-[#a6a6ad] cursor-not-allowed line-through"
                          : selectedDay === d.date
                          ? "border-[#18171d] bg-[#18171d] text-white"
                          : "border-[#e2e0e6] bg-white text-[#18171d] hover:bg-[#f5f6f9]"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  {slotsForDay.length === 0 ? (
                    <p className="text-[13px] text-[#d94848]">
                      No slots available on this date (blocked or off day).
                    </p>
                  ) : (
                    slotsForDay.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-[8px] border px-3.5 py-2 text-[13px] font-medium cursor-pointer ${
                          selectedSlot === slot
                            ? "border-[#18171d] bg-[#18171d] text-white"
                            : "border-[#e2e0e6] bg-white text-[#353241] hover:bg-[#fafaf8]"
                        }`}
                      >
                        {slot}
                      </button>
                    ))
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <input
                    type="text"
                    required
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    placeholder="Your full name"
                    className="h-[46px] rounded-[8px] border border-[#e2e0e6] px-3.5 text-[14px] focus:border-[#18171d] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={requesterHandle}
                    onChange={(e) => setRequesterHandle(e.target.value)}
                    placeholder="@handle or brand"
                    className="h-[46px] rounded-[8px] border border-[#e2e0e6] px-3.5 text-[14px] focus:border-[#18171d] focus:outline-none"
                  />
                </div>

                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="What would you like to discuss on this call?"
                  className="rounded-[8px] border border-[#e2e0e6] p-3.5 text-[14px] focus:border-[#18171d] focus:outline-none"
                />

                {error && <p className="text-[13px] text-[#d94848]">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting || slotsForDay.length === 0}
                  style={{ backgroundColor: color.hex }}
                  className="h-[48px] rounded-[10px] text-[15px] font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? "Sending request..."
                    : `Request Booking · ₹${sessionDetails.priceInr.toLocaleString("en-IN")}`}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
