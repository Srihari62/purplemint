"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useDashboardNavGuard } from "@/components/dashboard/DashboardShell";
import {
  DAYS_ORDER,
  DEFAULT_WEEKLY_HOURS,
  TIME_OPTIONS,
  formatSlotRange,
} from "@/lib/theme";
import type {
  AvailabilitySettings,
  CallBooking,
  CreatorProfile,
  DateOverride,
  DayName,
  WeeklyHoursMap,
} from "@/lib/types";

interface AvailabilityClientProps {
  initialProfile: CreatorProfile;
  initialSettings: AvailabilitySettings;
  initialOverrides: DateOverride[];
  initialBookings: CallBooking[];
  isDemoMode: boolean;
}

const TIMEZONES = [
  "Asia/Kolkata (IST)",
  "America/New_York (EST)",
  "Europe/London (GMT)",
  "Asia/Dubai (GST)",
  "Asia/Singapore (SGT)",
];

const MONTHS_CAL = [
  { year: 2026, monthIdx: 9, name: "October 2026", short: "Oct", upper: "OCT", days: 31, startOffsetMon: 3 },
  { year: 2026, monthIdx: 10, name: "November 2026", short: "Nov", upper: "NOV", days: 30, startOffsetMon: 6 },
  { year: 2026, monthIdx: 11, name: "December 2026", short: "Dec", upper: "DEC", days: 31, startOffsetMon: 1 },
];

export function AvailabilityClient({
  initialProfile,
  initialSettings,
  initialOverrides,
  initialBookings,
  isDemoMode,
}: AvailabilityClientProps) {
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<CreatorProfile>(initialProfile);
  const [savedSettings, setSavedSettings] = useState<AvailabilitySettings>(initialSettings);
  const [savedProfileBarter, setSavedProfileBarter] = useState({
    barter_enabled: initialProfile.barter_enabled,
    barter_min_value_inr: initialProfile.barter_min_value_inr,
    barter_notes: initialProfile.barter_notes || "",
  });

  // Editable draft state
  const [activeTab, setActiveTab] = useState<"availability" | "pricing">("availability");
  const [timezone, setTimezone] = useState(initialSettings.timezone);
  const [weeklyHours, setWeeklyHours] = useState<WeeklyHoursMap>(
    initialSettings.weekly_hours || DEFAULT_WEEKLY_HOURS
  );
  const [breakMinutes, setBreakMinutes] = useState(initialSettings.break_minutes);
  const [noticeHours, setNoticeHours] = useState(initialSettings.notice_hours);
  const [bookAheadDays, setBookAheadDays] = useState(initialSettings.book_ahead_days);

  // Pricing + Barter state
  const [videoPrice, setVideoPrice] = useState(initialSettings.video_30_price_inr);
  const [voicePrice, setVoicePrice] = useState(initialSettings.voice_15_price_inr);
  const [brandPrice, setBrandPrice] = useState(initialSettings.brand_30_price_inr);
  const [barterEnabled, setBarterEnabled] = useState(initialProfile.barter_enabled);
  const [barterMinValue, setBarterMinValue] = useState(initialProfile.barter_min_value_inr);
  const [barterNotes, setBarterNotes] = useState(initialProfile.barter_notes || "");

  // Overrides state
  const [overrides, setOverrides] = useState<DateOverride[]>(initialOverrides);

  // C25 inline add hours editor state
  const [addingDay, setAddingDay] = useState<DayName | null>(null);
  const [newFrom, setNewFrom] = useState("7:00 PM");
  const [newTo, setNewTo] = useState("9:00 PM");

  // C26 Copy hours popover state
  const [copySourceDay, setCopySourceDay] = useState<DayName | null>(null);
  const [copyTargets, setCopyTargets] = useState<DayName[]>([]);

  // C27 Add time off modal state
  const [timeOffModalOpen, setTimeOffModalOpen] = useState(false);
  const [calMonthPos, setCalMonthPos] = useState(0);
  const [selectedCalDays, setSelectedCalDays] = useState<number[]>([20, 21, 22]);
  const [overrideMode, setOverrideMode] = useState<"unavailable" | "custom">("unavailable");
  const [overrideCustomFrom, setOverrideCustomFrom] = useState("10:00 AM");
  const [overrideCustomTo, setOverrideCustomTo] = useState("1:00 PM");
  const [timeOffNote, setTimeOffNote] = useState("");

  // C40 / C40b / C41 / C42 save & unsaved guard state
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [leavePromptHref, setLeavePromptHref] = useState<string | null>(null);
  const [tabSwitchPrompt, setTabSwitchPrompt] = useState<"availability" | "pricing" | null>(null);

  const isAvailabilityDirty = useMemo(() => {
    return (
      timezone !== savedSettings.timezone ||
      breakMinutes !== savedSettings.break_minutes ||
      noticeHours !== savedSettings.notice_hours ||
      bookAheadDays !== savedSettings.book_ahead_days ||
      JSON.stringify(weeklyHours) !== JSON.stringify(savedSettings.weekly_hours)
    );
  }, [timezone, breakMinutes, noticeHours, bookAheadDays, weeklyHours, savedSettings]);

  const isPricingDirty = useMemo(() => {
    return (
      videoPrice !== savedSettings.video_30_price_inr ||
      voicePrice !== savedSettings.voice_15_price_inr ||
      brandPrice !== savedSettings.brand_30_price_inr ||
      barterEnabled !== savedProfileBarter.barter_enabled ||
      barterMinValue !== savedProfileBarter.barter_min_value_inr ||
      barterNotes !== savedProfileBarter.barter_notes
    );
  }, [videoPrice, voicePrice, brandPrice, barterEnabled, barterMinValue, barterNotes, savedSettings, savedProfileBarter]);

  const isDirty = isAvailabilityDirty || isPricingDirty;

  function showSavedNudge(msg: string) {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), 3000);
  }

  async function persistAllChanges(): Promise<boolean> {
    setSaving(true);
    try {
      const nextSettings: AvailabilitySettings = {
        ...savedSettings,
        timezone,
        weekly_hours: weeklyHours,
        break_minutes: breakMinutes,
        notice_hours: noticeHours,
        book_ahead_days: bookAheadDays,
        video_30_price_inr: videoPrice,
        voice_15_price_inr: voicePrice,
        brand_30_price_inr: brandPrice,
      };

      if (!isDemoMode) {
        await supabase.from("availability_settings").upsert(
          {
            creator_id: profile.id,
            timezone,
            weekly_hours: weeklyHours,
            break_minutes: breakMinutes,
            notice_hours: noticeHours,
            book_ahead_days: bookAheadDays,
            video_30_price_inr: videoPrice,
            voice_15_price_inr: voicePrice,
            brand_30_price_inr: brandPrice,
          },
          { onConflict: "creator_id" }
        );

        await supabase
          .from("creator_profiles")
          .update({
            barter_enabled: barterEnabled,
            barter_min_value_inr: barterMinValue,
            barter_notes: barterNotes || null,
          })
          .eq("id", profile.id);
      }

      setSavedSettings(nextSettings);
      setSavedProfileBarter({
        barter_enabled: barterEnabled,
        barter_min_value_inr: barterMinValue,
        barter_notes: barterNotes,
      });
      setProfile((p) => ({
        ...p,
        barter_enabled: barterEnabled,
        barter_min_value_inr: barterMinValue,
        barter_notes: barterNotes,
      }));
      showSavedNudge("Changes saved · Your booking page is updated");
      return true;
    } finally {
      setSaving(false);
    }
  }

  function discardDraftChanges() {
    setTimezone(savedSettings.timezone);
    setWeeklyHours(savedSettings.weekly_hours);
    setBreakMinutes(savedSettings.break_minutes);
    setNoticeHours(savedSettings.notice_hours);
    setBookAheadDays(savedSettings.book_ahead_days);
    setVideoPrice(savedSettings.video_30_price_inr);
    setVoicePrice(savedSettings.voice_15_price_inr);
    setBrandPrice(savedSettings.brand_30_price_inr);
    setBarterEnabled(savedProfileBarter.barter_enabled);
    setBarterMinValue(savedProfileBarter.barter_min_value_inr);
    setBarterNotes(savedProfileBarter.barter_notes);
  }

  function toggleDay(day: DayName) {
    setWeeklyHours((prev) => {
      const cur = prev[day];
      const nextEnabled = !cur.enabled;
      return {
        ...prev,
        [day]: {
          enabled: nextEnabled,
          slots:
            nextEnabled && cur.slots.length === 0
              ? [{ from: "10:00 AM", to: "4:00 PM" }]
              : cur.slots,
        },
      };
    });
  }

  function removeSlot(day: DayName, idx: number) {
    setWeeklyHours((prev) => {
      const nextSlots = prev[day].slots.filter((_, i) => i !== idx);
      return {
        ...prev,
        [day]: {
          enabled: nextSlots.length > 0 ? prev[day].enabled : false,
          slots: nextSlots,
        },
      };
    });
  }

  function confirmAddSlot(day: DayName) {
    setWeeklyHours((prev) => ({
      ...prev,
      [day]: {
        enabled: true,
        slots: [...prev[day].slots, { from: newFrom, to: newTo }],
      },
    }));
    setAddingDay(null);
  }

  function getDisabledTimesForDay(day: DayName): string[] {
    const used: string[] = [];
    weeklyHours[day].slots.forEach((s) => {
      used.push(s.from, s.to);
    });
    return used;
  }

  function applyCopyHours() {
    if (!copySourceDay) return;
    const sourceSlots = weeklyHours[copySourceDay].slots;
    setWeeklyHours((prev) => {
      const next = { ...prev };
      copyTargets.forEach((t) => {
        next[t] = {
          enabled: sourceSlots.length > 0,
          slots: sourceSlots.map((s) => ({ ...s })),
        };
      });
      return next;
    });
    setCopySourceDay(null);
    setCopyTargets([]);
  }

  const activeCal = MONTHS_CAL[calMonthPos];

  const existingBlockedSet = useMemo(() => {
    const set = new Set<number>();
    const monthStr = String(activeCal.monthIdx + 1).padStart(2, "0");
    overrides.forEach((ov) => {
      for (let d = 1; d <= activeCal.days; d++) {
        const dStr = `${activeCal.year}-${monthStr}-${String(d).padStart(2, "0")}`;
        if (dStr >= ov.start_date && dStr <= ov.end_date) {
          set.add(d);
        }
      }
    });
    return set;
  }, [overrides, activeCal]);

  const bookedDaysInMonth = useMemo(() => {
    const map = new Map<number, number>();
    const monthStr = String(activeCal.monthIdx + 1).padStart(2, "0");
    initialBookings.forEach((b) => {
      if (b.status !== "upcoming" && b.status !== "pending") return;
      const [y, m, d] = b.scheduled_date.split("-");
      if (Number(y) === activeCal.year && m === monthStr) {
        const dayNum = Number(d);
        map.set(dayNum, (map.get(dayNum) ?? 0) + 1);
      }
    });
    return map;
  }, [initialBookings, activeCal]);

  const activeMonthOverrides = useMemo(() => {
    return overrides.filter((o) => o.month_label === activeCal.upper);
  }, [overrides, activeCal]);

  const affectedCallsInSelection = useMemo(() => {
    if (selectedCalDays.length === 0) return [];
    const monthStr = String(activeCal.monthIdx + 1).padStart(2, "0");
    return initialBookings.filter((b) => {
      if (b.status !== "upcoming" && b.status !== "pending") return false;
      const [y, m, d] = b.scheduled_date.split("-");
      return (
        Number(y) === activeCal.year &&
        m === monthStr &&
        selectedCalDays.includes(Number(d))
      );
    });
  }, [selectedCalDays, initialBookings, activeCal]);

  const selectedRangeSummary = useMemo(() => {
    if (selectedCalDays.length === 0) return "Select dates on the calendar";
    const sorted = [...selectedCalDays].sort((a, b) => a - b);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const d1 = new Date(activeCal.year, activeCal.monthIdx, first);
    const d2 = new Date(activeCal.year, activeCal.monthIdx, last);
    const suffix =
      overrideMode === "unavailable"
        ? `${sorted.length} day${sorted.length === 1 ? "" : "s"} off`
        : `${formatSlotRange(overrideCustomFrom, overrideCustomTo)} (${sorted.length} day${sorted.length === 1 ? "" : "s"})`;

    if (first === last) {
      return `${weekdayNames[d1.getDay()]}, ${activeCal.short} ${first} · ${suffix}`;
    }
    return `${weekdayNames[d1.getDay()]}, ${activeCal.short} ${first} – ${weekdayNames[d2.getDay()]}, ${activeCal.short} ${last} · ${suffix}`;
  }, [selectedCalDays, activeCal, overrideMode, overrideCustomFrom, overrideCustomTo]);

  function handleCalendarDayClick(dayNum: number) {
    if (existingBlockedSet.has(dayNum)) return;
    setSelectedCalDays((prev) => {
      if (prev.includes(dayNum)) {
        return prev.filter((x) => x !== dayNum);
      }
      if (prev.length === 1) {
        const a = Math.min(prev[0], dayNum);
        const b = Math.max(prev[0], dayNum);
        const range: number[] = [];
        for (let k = a; k <= b; k++) {
          if (!existingBlockedSet.has(k)) range.push(k);
        }
        return range;
      }
      return [...prev, dayNum];
    });
  }

  async function handleSaveTimeOff(e: React.FormEvent) {
    e.preventDefault();
    if (selectedCalDays.length === 0) return;
    const sorted = [...selectedCalDays].sort((a, b) => a - b);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const dayRange = first === last ? String(first) : `${first}–${last}`;
    const monthStr = String(activeCal.monthIdx + 1).padStart(2, "0");
    const startStr = `${activeCal.year}-${monthStr}-${String(first).padStart(2, "0")}`;
    const endStr = `${activeCal.year}-${monthStr}-${String(last).padStart(2, "0")}`;

    const customHoursLabel =
      overrideMode === "custom"
        ? formatSlotRange(overrideCustomFrom, overrideCustomTo)
        : null;

    const newRow = {
      creator_id: profile.id,
      date_range_label: `${activeCal.short} ${dayRange}`,
      month_label: activeCal.upper,
      day_range_label: dayRange,
      start_date: startStr,
      end_date: endStr,
      note: timeOffNote.trim() || (overrideMode === "unavailable" ? "Time off" : "Custom hours"),
      is_unavailable: overrideMode === "unavailable",
      custom_hours: customHoursLabel,
    };

    if (!isDemoMode) {
      const { data } = await supabase
        .from("date_overrides")
        .insert(newRow)
        .select("*")
        .single();
      if (data) {
        setOverrides((prev) => [...prev, data as DateOverride]);
      }
    } else {
      setOverrides((prev) => [...prev, { ...newRow, id: `local-ov-${Date.now()}` }]);
    }

    setTimeOffModalOpen(false);
    setTimeOffNote("");
    showSavedNudge(
      overrideMode === "unavailable"
        ? `Added time off · ${activeCal.short} ${dayRange}`
        : `Updated hours · ${activeCal.short} ${dayRange}`
    );
  }

  async function handleDeleteOverride(id: string) {
    setOverrides((prev) => prev.filter((o) => o.id !== id));
    if (!isDemoMode) {
      await supabase.from("date_overrides").delete().eq("id", id);
    }
    showSavedNudge("Date override removed");
  }

  function handleBackToCalls() {
    if (isDirty) {
      setLeavePromptHref("/bookings");
    } else {
      router.push("/bookings");
    }
  }

  function handleSwitchTab(nextTab: "availability" | "pricing") {
    if (nextTab === activeTab) return;
    if (isDirty) {
      setTabSwitchPrompt(nextTab);
    } else {
      setActiveTab(nextTab);
    }
  }

  useDashboardNavGuard((href) => {
    if (isDirty) {
      setLeavePromptHref(href);
      return false;
    }
    return true;
  });

  return (
    <>
      <div className="mx-auto max-w-[1160px] px-8 py-7 pb-24 flex flex-col gap-6">
        {/* Top Back Row */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleBackToCalls}
            className="flex items-center gap-2 text-[14px] font-medium text-[#353241] hover:text-[#18171d] cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/7eae4cc3190be443.svg" alt="" className="size-3.5" />
            <span>Calls</span>
          </button>

          {/* Sub-navigation Tabs: Availability | Pricing */}
          <div className="inline-flex rounded-[10px] border border-[#e2e0e6] bg-[#f5f6f9] p-1">
            {(
              [
                { id: "availability", label: "Availability" },
                { id: "pricing", label: "Pricing" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchTab(tab.id)}
                className={`rounded-[8px] px-4 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-white text-[#18171d] shadow-xs"
                    : "text-[#5f5f69] hover:text-[#18171d]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">
              {activeTab === "availability" ? "Manage availability" : "Call pricing & collabs"}
            </h1>
            <p className="mt-0.5 text-[14px] text-[#5f5f69]">
              {activeTab === "availability"
                ? "Set when fans and brands can book video or voice calls with you."
                : "Set rates for fan calls, brand discovery calls, and barter collaborations."}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {activeTab === "availability" && (
              <FigmaSimpleDropdown
                value={timezone}
                options={TIMEZONES.map((tz) => ({ value: tz, label: tz }))}
                onChange={setTimezone}
                iconSrc="/assets/e26250fd24cb3f71.svg"
              />
            )}

            <button
              type="button"
              onClick={persistAllChanges}
              disabled={!isDirty || saving}
              className={`h-[40px] rounded-[10px] px-5 text-[14px] font-semibold transition-colors cursor-pointer ${
                saving
                  ? "bg-[#18171d] text-white opacity-80"
                  : isDirty
                  ? "bg-[#18171d] text-white hover:bg-[#2b2933]"
                  : "bg-[#e5e5e8] text-[#a6a6ad] cursor-not-allowed"
              }`}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </header>

        {activeTab === "availability" ? (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 items-start">
            {/* Left: Card / Weekly hours (Figma 3:6216) */}
            <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-6 flex flex-col gap-5">
              <div>
                <h2 className="text-[17px] font-semibold text-[#18171d]">Weekly hours</h2>
                <p className="mt-1 text-[13px] text-[#5f5f69]">
                  Tag each block or let fans and brands pick open windows from your schedule.
                </p>
              </div>

              <div className="divide-y divide-[#e2e0e6]">
                {DAYS_ORDER.map((day) => {
                  const cfg = weeklyHours[day];
                  const isEditingThisDay = addingDay === day;
                  const usedTimes = getDisabledTimesForDay(day);

                  return (
                    <div key={day} className="relative py-4 flex flex-col gap-3">
                      <div className="flex flex-wrap items-start gap-4">
                        <div className="flex w-[140px] items-center gap-3 pt-1.5">
                          <input
                            type="checkbox"
                            checked={cfg.enabled}
                            onChange={() => toggleDay(day)}
                            className="size-[18px] rounded accent-[#18171d] cursor-pointer"
                            aria-label={`Enable ${day}`}
                          />
                          <span
                            className={`text-[14px] font-medium ${
                              cfg.enabled ? "text-[#18171d]" : "text-[#8a8a96]"
                            }`}
                          >
                            {day}
                          </span>
                        </div>

                        {/* Time Blocks */}
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          {!cfg.enabled ? (
                            <span className="py-1.5 text-[14px] text-[#8a8a96]">
                              Unavailable
                            </span>
                          ) : (
                            <>
                              {cfg.slots.map((slot, idx) => (
                                <div
                                  key={idx}
                                  className="inline-flex items-center gap-2 rounded-[8px] border border-[#e2e0e6] bg-[#fafaf8] px-3 py-1.5 text-[13px] font-medium text-[#18171d]"
                                >
                                  <span>{formatSlotRange(slot.from, slot.to)}</span>
                                  <button
                                    type="button"
                                    onClick={() => removeSlot(day, idx)}
                                    className="text-[#8a8a96] hover:text-[#d94848] text-[12px] cursor-pointer"
                                    aria-label={`Remove ${slot.from} to ${slot.to}`}
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() => {
                                  setAddingDay(day);
                                  setNewFrom("7:00 PM");
                                  setNewTo("9:00 PM");
                                }}
                                className="flex size-[30px] items-center justify-center rounded-[8px] border border-[#e2e0e6] bg-white text-[16px] text-[#353241] hover:bg-[#f5f6f9] cursor-pointer"
                                title="Add hours"
                              >
                                +
                              </button>
                            </>
                          )}
                        </div>

                        {/* Copy button (C26) */}
                        <div className="relative pt-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setCopySourceDay((cur) => (cur === day ? null : day));
                              setCopyTargets([]);
                            }}
                            className="text-[13px] font-medium text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
                          >
                            Copy
                          </button>

                          {copySourceDay === day && (
                            <div className="absolute right-0 top-8 z-30 w-[265px] rounded-[12px] border border-[#e2e0e6] bg-white p-3.5 shadow-xl flex flex-col gap-3">
                              <p className="text-[12px] font-semibold text-[#18171d]">
                                Copy {day} hours to...
                              </p>
                              <div className="space-y-1.5">
                                {DAYS_ORDER.filter((d) => d !== day).map((target) => {
                                  const same =
                                    JSON.stringify(weeklyHours[target].slots) ===
                                    JSON.stringify(cfg.slots);
                                  const turnsOn = !weeklyHours[target].enabled && cfg.slots.length > 0;
                                  const checked = copyTargets.includes(target);

                                  return (
                                    <label
                                      key={target}
                                      className="flex items-center justify-between rounded-[6px] px-2 py-1 hover:bg-[#f5f6f9] cursor-pointer text-[13px]"
                                    >
                                      <span className="flex items-center gap-2">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            setCopyTargets((prev) =>
                                              prev.includes(target)
                                                ? prev.filter((x) => x !== target)
                                                : [...prev, target]
                                            )
                                          }
                                          className="accent-[#18171d]"
                                        />
                                        <span className="text-[#18171d]">{target}</span>
                                      </span>
                                      {same && (
                                        <span className="text-[11px] text-[#8a8a96]">
                                          Same hours
                                        </span>
                                      )}
                                      {!same && turnsOn && (
                                        <span className="text-[11px] text-[#1a9e58]">
                                          Turns it on
                                        </span>
                                      )}
                                    </label>
                                  );
                                })}
                              </div>
                              <div className="flex justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setCopySourceDay(null)}
                                  className="px-2.5 py-1 text-[12px] text-[#5f5f69] cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={applyCopyHours}
                                  disabled={copyTargets.length === 0}
                                  className="rounded-[8px] bg-[#18171d] px-3 py-1.5 text-[12px] font-semibold text-white disabled:bg-[#e5e5e8] disabled:text-[#a6a6ad] cursor-pointer"
                                >
                                  Apply
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* C25 Inline Add Hours Editor with Custom Figma Time list dropdown (3:6353) */}
                      {isEditingThisDay && (
                        <div className="ml-[156px] flex flex-wrap items-center gap-2 rounded-[10px] border border-[#e2e0e6] bg-[#fafaf8] p-2 w-fit">
                          <FigmaTimeDropdown
                            value={newFrom}
                            disabledTimes={usedTimes}
                            onChange={setNewFrom}
                          />
                          <span className="text-[#5f5f69]">–</span>
                          <FigmaTimeDropdown
                            value={newTo}
                            disabledTimes={usedTimes}
                            onChange={setNewTo}
                          />
                          <button
                            type="button"
                            onClick={() => confirmAddSlot(day)}
                            className="flex size-[28px] items-center justify-center rounded-[7px] bg-[#18171d] text-[13px] text-white hover:bg-[#2b2933] cursor-pointer"
                            title="Confirm slot"
                          >
                            ✓
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingDay(null)}
                            className="flex size-[28px] items-center justify-center rounded-[7px] border border-[#e2e0e6] bg-white text-[12px] text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
                            title="Cancel"
                          >
                            ✕
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="rounded-[10px] bg-[#f5f6f9] p-3.5 text-[13px] text-[#5f5f69]">
                Every request needs your approval. Pending requests expire automatically after 48h, or 2h before the scheduled start time.
              </div>
            </div>

            {/* Right Column: Time off + Booking rules */}
            <div className="flex flex-col gap-4">
              {/* Time off & date overrides */}
              <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-[#18171d]">
                    Time off &amp; date overrides
                  </h2>
                  <p className="mt-1 text-[13px] text-[#5f5f69]">
                    Block days off or change hours for a specific trip or event.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  {overrides.map((ov) => (
                    <div
                      key={ov.id}
                      className="flex items-center gap-3 rounded-[10px] border border-[#e2e0e6] bg-[#fafaf8] px-3 py-2.5"
                    >
                      <div className="flex w-[44px] flex-col items-center text-center leading-tight">
                        <span className="text-[10px] font-semibold text-[#8a8a96]">
                          {ov.month_label}
                        </span>
                        <span className="text-[14px] font-bold text-[#18171d]">
                          {ov.day_range_label}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[#18171d]">
                          {ov.note}
                        </p>
                        <p className="text-[12px] text-[#5f5f69]">
                          {ov.is_unavailable ? "Unavailable all day" : ov.custom_hours}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteOverride(ov.id)}
                        className="text-[#8a8a96] hover:text-[#d94848] text-[14px] cursor-pointer"
                        aria-label={`Remove ${ov.date_range_label}`}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCalMonthPos(0);
                    setSelectedCalDays([20, 21, 22]);
                    setOverrideMode("unavailable");
                    setTimeOffNote("");
                    setTimeOffModalOpen(true);
                  }}
                  className="h-[38px] w-full rounded-[10px] border border-[#e2e0e6] bg-white text-[13px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
                >
                  Add time off or override
                </button>
              </div>

              {/* Booking rules (Figma 3:6334) */}
              <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-[#18171d]">Booking rules</h2>
                  <p className="mt-1 text-[13px] text-[#5f5f69]">
                    Recommended settings — most creators keep these defaults.
                  </p>
                </div>

                <div className="space-y-3.5 text-[13px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#353241]">Break between calls</span>
                    <FigmaSimpleDropdown
                      value={String(breakMinutes)}
                      options={[
                        { value: "0", label: "No break" },
                        { value: "10", label: "10 min" },
                        { value: "15", label: "15 min" },
                        { value: "30", label: "30 min" },
                      ]}
                      onChange={(v) => setBreakMinutes(Number(v))}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#353241]">Notice before a booking</span>
                    <FigmaSimpleDropdown
                      value={String(noticeHours)}
                      options={[
                        { value: "2", label: "2 hours" },
                        { value: "12", label: "12 hours" },
                        { value: "24", label: "24 hours" },
                        { value: "48", label: "48 hours" },
                      ]}
                      onChange={(v) => setNoticeHours(Number(v))}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#353241]">Book up to</span>
                    <FigmaSimpleDropdown
                      value={String(bookAheadDays)}
                      options={[
                        { value: "14", label: "14 days ahead" },
                        { value: "30", label: "30 days ahead" },
                        { value: "60", label: "60 days ahead" },
                      ]}
                      onChange={(v) => setBookAheadDays(Number(v))}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBreakMinutes(15);
                    setNoticeHours(24);
                    setBookAheadDays(30);
                  }}
                  className="text-left text-[12px] font-medium text-[#5f5f69] hover:text-[#18171d] underline cursor-pointer"
                >
                  Reset to recommended
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Pricing Tab */
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
            <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-6 flex flex-col gap-5">
              <div>
                <h2 className="text-[17px] font-semibold text-[#18171d]">Call rates</h2>
                <p className="mt-1 text-[13px] text-[#5f5f69]">
                  Set transparent prices for fans and brands booking your time.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 rounded-[12px] border border-[#e2e0e6] p-4">
                  <div>
                    <p className="text-[15px] font-semibold text-[#18171d]">1:1 Video Call · 30 min</p>
                    <p className="text-[13px] text-[#5f5f69]">For fan coaching, Q&amp;A, and deep-dive reviews</p>
                  </div>
                  <div className="flex items-center rounded-[8px] border border-[#e2e0e6] px-3 h-[42px]">
                    <span className="text-[#5f5f69] mr-1">₹</span>
                    <input
                      type="number"
                      value={videoPrice}
                      onChange={(e) => setVideoPrice(Number(e.target.value))}
                      className="w-[88px] text-right font-semibold text-[#18171d] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-[12px] border border-[#e2e0e6] p-4">
                  <div>
                    <p className="text-[15px] font-semibold text-[#18171d]">1:1 Voice Call · 15 min</p>
                    <p className="text-[13px] text-[#5f5f69]">Quick check-ins, audio feedback, and pep talks</p>
                  </div>
                  <div className="flex items-center rounded-[8px] border border-[#e2e0e6] px-3 h-[42px]">
                    <span className="text-[#5f5f69] mr-1">₹</span>
                    <input
                      type="number"
                      value={voicePrice}
                      onChange={(e) => setVoicePrice(Number(e.target.value))}
                      className="w-[88px] text-right font-semibold text-[#18171d] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-[12px] border border-[#e2e0e6] p-4">
                  <div>
                    <p className="text-[15px] font-semibold text-[#18171d]">Brand Collab Call · 30 min</p>
                    <p className="text-[13px] text-[#5f5f69]">Sponsored campaign discovery &amp; deliverable scoping</p>
                  </div>
                  <div className="flex items-center rounded-[8px] border border-[#e2e0e6] px-3 h-[42px]">
                    <span className="text-[#5f5f69] mr-1">₹</span>
                    <input
                      type="number"
                      value={brandPrice}
                      onChange={(e) => setBrandPrice(Number(e.target.value))}
                      className="w-[88px] text-right font-semibold text-[#18171d] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#18171d]">
                  Barter collaborations
                </h2>
                <input
                  type="checkbox"
                  checked={barterEnabled}
                  onChange={(e) => setBarterEnabled(e.target.checked)}
                  className="size-[18px] accent-[#18171d] cursor-pointer"
                />
              </div>
              <p className="text-[13px] text-[#5f5f69]">
                Whether brands can offer you a product-exchange deal instead of a paid one — based on your Instagram follower count.
              </p>
              <div className="flex items-center gap-2 text-[12px] text-[#353241]">
                <span className="size-2 rounded-full bg-[#1a9e58]" />
                <span>Available to you — under 10,000 Instagram followers</span>
              </div>
              {barterEnabled && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[12px] font-semibold text-[#353241]">
                      Minimum product value (₹)
                    </label>
                    <input
                      type="number"
                      value={barterMinValue}
                      onChange={(e) => setBarterMinValue(Number(e.target.value))}
                      className="h-[40px] rounded-[8px] border border-[#e2e0e6] px-3 text-[14px] text-[#18171d] focus:border-[#18171d] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[12px] font-semibold text-[#353241]">
                      Collaboration notes
                    </label>
                    <textarea
                      rows={3}
                      value={barterNotes}
                      onChange={(e) => setBarterNotes(e.target.value)}
                      className="rounded-[8px] border border-[#e2e0e6] p-3 text-[13px] text-[#18171d] focus:border-[#18171d] focus:outline-none"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom-right Floating booking link pill */}
      <div className="fixed bottom-5 right-6 z-30 flex items-center gap-3 rounded-[14px] border border-[#e2e0e6] bg-white px-4 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/e26250fd24cb3f71.svg" alt="" className="size-4" />
        <div className="leading-tight mr-2">
          <p className="text-[11px] text-[#8a8a96]">Your booking page</p>
          <p className="text-[13px] font-semibold text-[#18171d]">
            creators.app/book/{profile.username}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") {
              navigator.clipboard?.writeText(`${window.location.origin}/book/${profile.username}`);
            }
            showSavedNudge("Booking link copied");
          }}
          className="rounded-[8px] border border-[#e2e0e6] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
        >
          Copy
        </button>
        <Link
          href={`/book/${profile.username}`}
          className="flex items-center gap-1.5 rounded-[8px] bg-[#18171d] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-[#2b2933]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/10a578d08c9d8474.svg" alt="" className="size-3.5" />
          <span>Open</span>
        </Link>
      </div>

      {/* C27 Exact Figma Add Unavailable Days Modal (560px) */}
      {timeOffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18171d]/45 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveTimeOff}
            className="w-full max-w-[560px] rounded-[18px] bg-white p-[28px] shadow-2xl flex flex-col gap-[16px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[20px] font-semibold text-[#18171d]">
                  Add time off
                </h3>
                <p className="mt-1 text-[13px] text-[#5f5f69]">
                  Block days off, or change your hours on specific dates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTimeOffModalOpen(false)}
                className="text-[16px] text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Mode Toggle: Unavailable all day vs Custom hours */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOverrideMode("unavailable")}
                className={`flex-1 rounded-[10px] border py-2 text-[13px] font-semibold cursor-pointer ${
                  overrideMode === "unavailable"
                    ? "border-[#18171d] bg-[#18171d] text-white"
                    : "border-[#e2e0e6] bg-white text-[#353241]"
                }`}
              >
                Unavailable all day
              </button>
              <button
                type="button"
                onClick={() => setOverrideMode("custom")}
                className={`flex-1 rounded-[10px] border py-2 text-[13px] font-semibold cursor-pointer ${
                  overrideMode === "custom"
                    ? "border-[#18171d] bg-[#18171d] text-white"
                    : "border-[#e2e0e6] bg-white text-[#353241]"
                }`}
              >
                Custom hours
              </button>
            </div>

            {/* Monday-start Calendar matching Figma 3:8205 */}
            <div className="rounded-[14px] border border-[#e2e0e6] bg-white p-[17px] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={calMonthPos === 0}
                  onClick={() => {
                    setCalMonthPos((m) => Math.max(0, m - 1));
                    setSelectedCalDays([]);
                  }}
                  className="p-1 text-[#353241] disabled:opacity-30 cursor-pointer"
                >
                  ‹
                </button>
                <span className="text-[14px] font-semibold text-[#18171d]">
                  {activeCal.name}
                </span>
                <button
                  type="button"
                  disabled={calMonthPos === MONTHS_CAL.length - 1}
                  onClick={() => {
                    setCalMonthPos((m) => Math.min(MONTHS_CAL.length - 1, m + 1));
                    setSelectedCalDays([]);
                  }}
                  className="p-1 text-[#353241] disabled:opacity-30 cursor-pointer"
                >
                  ›
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[12px]">
                {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
                  <span key={d} className="py-1 font-medium text-[#8a8a96]">
                    {d}
                  </span>
                ))}
                {Array.from({ length: activeCal.startOffsetMon }).map((_, i) => (
                  <span key={`empty-${i}`} className="h-[34px]" />
                ))}
                {Array.from({ length: activeCal.days }, (_, i) => i + 1).map((dayNum) => {
                  const alreadyOff = existingBlockedSet.has(dayNum);
                  const picked = selectedCalDays.includes(dayNum);
                  const hasBookedCalls = bookedDaysInMonth.has(dayNum);
                  return (
                    <button
                      key={dayNum}
                      type="button"
                      disabled={alreadyOff}
                      onClick={() => handleCalendarDayClick(dayNum)}
                      title={
                        hasBookedCalls
                          ? `${bookedDaysInMonth.get(dayNum)} confirmed call(s) on this day`
                          : undefined
                      }
                      className={`relative flex h-[36px] flex-col items-center justify-center rounded-[8px] font-medium transition-colors ${
                        alreadyOff
                          ? "bg-[#f5f6f9] text-[#a6a6ad] line-through cursor-not-allowed"
                          : picked
                          ? "bg-[#18171d] text-white cursor-pointer"
                          : "bg-white text-[#18171d] hover:bg-[#f5f6f9] cursor-pointer"
                      }`}
                    >
                      <span>{dayNum}</span>
                      {hasBookedCalls && !alreadyOff && (
                        <span
                          className={`mt-0.5 size-1 rounded-full ${
                            picked ? "bg-[#f5a623]" : "bg-[#d97706]"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8a8a96]">
                <span>
                  {activeMonthOverrides.length > 0
                    ? activeMonthOverrides
                        .map(
                          (o) =>
                            `${o.date_range_label} is already ${o.is_unavailable ? "off" : o.custom_hours} (${o.note})`
                        )
                        .join(" · ")
                    : "Click dates to select a range."}
                </span>
                {bookedDaysInMonth.size > 0 && (
                  <span className="inline-flex items-center gap-1 text-[#b06810] font-medium">
                    <span className="size-1.5 rounded-full bg-[#d97706]" />
                    <span>Booked call</span>
                  </span>
                )}
              </div>
            </div>

            {overrideMode === "custom" && (
              <div className="flex items-center gap-2 rounded-[10px] border border-[#e2e0e6] bg-[#fafaf8] px-3.5 py-2.5">
                <span className="text-[13px] font-medium text-[#353241] mr-auto">
                  Hours for selected dates
                </span>
                <FigmaTimeDropdown
                  value={overrideCustomFrom}
                  disabledTimes={[]}
                  onChange={setOverrideCustomFrom}
                />
                <span className="text-[#5f5f69]">–</span>
                <FigmaTimeDropdown
                  value={overrideCustomTo}
                  disabledTimes={[]}
                  onChange={setOverrideCustomTo}
                />
              </div>
            )}

            {/* Range Summary Pill */}
            <div className="flex items-center gap-2 rounded-[10px] bg-[#f5f6f9] px-3 py-2.5 text-[13px] font-medium text-[#18171d]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/b092730c0e71cf32.svg" alt="" className="size-3.5" />
              <span>{selectedRangeSummary}</span>
            </div>

            {/* Optional Note */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold text-[#353241]">
                Note for yourself (optional)
              </label>
              <input
                type="text"
                value={timeOffNote}
                onChange={(e) => setTimeOffNote(e.target.value)}
                placeholder="e.g. Goa shoot"
                className="h-[40px] rounded-[8px] border border-[#e2e0e6] px-3 text-[14px] text-[#18171d] focus:border-[#18171d] focus:outline-none"
              />
            </div>

            {/* Affected Calls Warning (Figma 3:8304) */}
            {affectedCallsInSelection.length > 0 && (
              <div className="rounded-[12px] border border-[#f5d0a9] bg-[#fff4e5] px-[16px] py-[14px] flex flex-col gap-[10px]">
                <div className="flex items-center gap-[8px] text-[13px] font-semibold text-[#9a5400]">
                  <svg
                    className="size-[14px] shrink-0 text-[#d97706]"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M7.134 2.5a1 1 0 0 1 1.732 0l5.196 9a1 1 0 0 1-.866 1.5H2.804a1 1 0 0 1-.866-1.5l5.196-9Z"
                      fill="currentColor"
                      fillOpacity="0.16"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M8 5.9v3.1"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <circle cx="8" cy="11.2" r="0.85" fill="currentColor" />
                  </svg>
                  <span>
                    {affectedCallsInSelection.length} confirmed call
                    {affectedCallsInSelection.length === 1 ? "" : "s"} fall on these days
                  </span>
                </div>
                <div className="space-y-1.5 text-[13px]">
                  {affectedCallsInSelection.map((c) => (
                    <div key={c.id} className="flex flex-wrap items-baseline gap-2">
                      <span className="font-semibold text-[#18171d]">{c.requester_name}</span>
                      <span className="text-[12px] text-[#5f5f69]">
                        {c.scheduled_label} · {c.call_type === "video" ? "Video" : "Voice"}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[12px] leading-[18px] text-[#5f5f69]">
                  These calls stay booked. If you can&apos;t make them, cancel or reschedule from{" "}
                  <Link href="/bookings" className="font-semibold text-[#18171d] underline hover:opacity-75">
                    Bookings
                  </Link>
                  .
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setTimeOffModalOpen(false)}
                className="rounded-[10px] border border-[#e2e0e6] bg-white px-5 py-2.5 text-[14px] font-semibold text-[#18171d] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={selectedCalDays.length === 0}
                className="rounded-[10px] bg-[#18171d] px-5 py-2.5 text-[14px] font-semibold text-white disabled:bg-[#e5e5e8] disabled:text-[#a6a6ad] cursor-pointer"
              >
                {overrideMode === "unavailable" ? "Add time off" : "Save override"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* C41 Leaving With Unsaved Changes Modal (440px Figma layout) */}
      {leavePromptHref && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18171d]/45 p-4">
          <div className="w-full max-w-[440px] rounded-[18px] bg-white p-[24px] shadow-2xl flex flex-col gap-3.5">
            <h3 className="text-[18px] font-semibold text-[#18171d]">
              Save your changes?
            </h3>
            <p className="text-[14px] leading-[21px] text-[#5f5f69]">
              You made changes to your availability. Save them before leaving?
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = leavePromptHref;
                  setLeavePromptHref(null);
                  discardDraftChanges();
                  router.push(target);
                }}
                className="h-[42px] rounded-[10px] border border-[#e2e0e6] bg-white text-[14px] font-semibold text-[#d94848] hover:bg-[#fff8f8] cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = leavePromptHref;
                  await persistAllChanges();
                  setLeavePromptHref(null);
                  router.push(target);
                }}
                className="h-[42px] rounded-[10px] bg-[#18171d] text-[14px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
              >
                Save and leave
              </button>
            </div>
            <button
              type="button"
              onClick={() => setLeavePromptHref(null)}
              className="pt-1 text-center text-[13px] font-medium text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
            >
              Keep editing
            </button>
          </div>
        </div>
      )}

      {/* C42 Switching Tab With Unsaved Changes Modal (440px Figma layout) */}
      {tabSwitchPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18171d]/45 p-4">
          <div className="w-full max-w-[440px] rounded-[18px] bg-white p-[24px] shadow-2xl flex flex-col gap-3.5">
            <h3 className="text-[18px] font-semibold text-[#18171d]">
              Save changes to {activeTab}?
            </h3>
            <p className="text-[14px] leading-[21px] text-[#5f5f69]">
              You changed your {activeTab === "availability" ? "weekly hours" : "pricing"}. Save them before switching to {tabSwitchPrompt}?
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  discardDraftChanges();
                  setActiveTab(tabSwitchPrompt);
                  setTabSwitchPrompt(null);
                }}
                className="h-[42px] rounded-[10px] border border-[#e2e0e6] bg-white text-[14px] font-semibold text-[#d94848] hover:bg-[#fff8f8] cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={async () => {
                  await persistAllChanges();
                  setActiveTab(tabSwitchPrompt);
                  setTabSwitchPrompt(null);
                }}
                className="h-[42px] rounded-[10px] bg-[#18171d] text-[14px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
              >
                Save {activeTab}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setTabSwitchPrompt(null)}
              className="pt-1 text-center text-[13px] font-medium text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
            >
              Stay on {activeTab === "availability" ? "Availability" : "Pricing"}
            </button>
          </div>
        </div>
      )}

      {/* C40b Emerald Green Figma Saved Nudge */}
      {savedToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 rounded-[12px] bg-[#1a9e58] px-5 py-3 text-[13px] font-semibold text-white shadow-[0_10px_28px_rgba(26,158,88,0.35)]">
          <span>✓</span>
          <span>{savedToast}</span>
        </div>
      )}
    </>
  );
}

/** Custom Figma Popover for Time List (3:6353) with "In use" states & checkmarks */
function FigmaTimeDropdown({
  value,
  disabledTimes,
  onChange,
}: {
  value: string;
  disabledTimes: string[];
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-[34px] min-w-[100px] items-center justify-between gap-2 rounded-[8px] border border-[#e2e0e6] bg-white px-2.5 text-[13px] font-medium text-[#18171d] hover:border-[#18171d]/40 cursor-pointer"
      >
        <span>{value}</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/4324903c446e2b72.svg" alt="" className="size-3 opacity-70" />
      </button>

      {open && (
        <div className="absolute left-0 top-[38px] z-50 w-[196px] rounded-[12px] border border-[#e2e0e6] bg-white p-[7px] shadow-[0_12px_32px_rgba(0,0,0,0.14)]">
          <div className="max-h-[210px] overflow-y-auto space-y-0.5">
            {TIME_OPTIONS.map((opt) => {
              const inUse = disabledTimes.includes(opt) && opt !== value;
              const selected = opt === value;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={inUse}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`flex h-[31px] w-full items-center justify-between rounded-[7px] px-[10px] text-[13px] transition-colors ${
                    inUse
                      ? "text-[#a6a6ad] cursor-not-allowed"
                      : selected
                      ? "bg-[#f5f6f9] font-semibold text-[#18171d] cursor-pointer"
                      : "text-[#18171d] hover:bg-[#f5f6f9] cursor-pointer"
                  }`}
                >
                  <span>{opt}</span>
                  {inUse && (
                    <span className="text-[11px] font-normal text-[#a6a6ad]">
                      In use
                    </span>
                  )}
                  {selected && (
                    <span className="text-[12px] font-semibold text-[#18171d]">✓</span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="my-1.5 h-px w-full bg-[#e2e0e6]" />
          <p className="px-2 pb-1 text-[11px] leading-[14px] text-[#8a8a96]">
            Times already in your hours are greyed out
          </p>
        </div>
      )}
    </div>
  );
}

/** Custom Figma Dropdown for Booking Rules & Timezone */
function FigmaSimpleDropdown({
  value,
  options,
  onChange,
  iconSrc,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
  iconSrc?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-[34px] items-center justify-between gap-2 rounded-[9px] border border-[#e2e0e6] bg-white px-3 text-[13px] font-medium text-[#18171d] hover:border-[#18171d]/40 cursor-pointer"
      >
        <span className="flex items-center gap-2 whitespace-nowrap">
          {iconSrc && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={iconSrc} alt="" className="size-3.5" />
          )}
          <span>{current?.label}</span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/4324903c446e2b72.svg" alt="" className="size-3 opacity-70" />
      </button>

      {open && (
        <div className="absolute right-0 top-[38px] z-50 min-w-[175px] rounded-[12px] border border-[#e2e0e6] bg-white p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.14)] space-y-0.5">
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-[7px] px-2.5 py-1.5 text-[13px] cursor-pointer ${
                  selected
                    ? "bg-[#f5f6f9] font-semibold text-[#18171d]"
                    : "text-[#18171d] hover:bg-[#f5f6f9]"
                }`}
              >
                <span className="whitespace-nowrap">{opt.label}</span>
                {selected && <span className="ml-2 text-[12px]">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
