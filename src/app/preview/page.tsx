"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { THEME_COLORS, THEME_FONTS } from "@/lib/theme";
import { DEMO_AANYA_ID } from "@/lib/workspace";
import { CreatorSiteView } from "@/components/creator/CreatorSiteView";
import type {
  CreatorHighlight,
  CreatorPost,
  CreatorProfile,
  SubscriptionPlan,
  ThemeColorId,
  ThemeFontId,
} from "@/lib/types";

export default function WebsitePreviewCustomizePage() {
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [highlights, setHighlights] = useState<CreatorHighlight[]>([]);
  const [posts, setPosts] = useState<CreatorPost[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [themeColor, setThemeColor] = useState<ThemeColorId>("purple");
  const [themeFont, setThemeFont] = useState<ThemeFontId>("geist");
  const [saving, setSaving] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(798);
  const [contentHeight, setContentHeight] = useState(1950);

  useEffect(() => {
    const vp = viewportRef.current;
    const ct = contentRef.current;
    if (!vp) return;
    const update = () => {
      if (vp.clientWidth > 0) setViewportWidth(vp.clientWidth);
      if (ct && ct.scrollHeight > 0) setContentHeight(ct.scrollHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(vp);
    if (ct) ro.observe(ct);
    return () => ro.disconnect();
  }, [profile, themeColor, themeFont, posts.length]);

  const previewScale = Math.min(0.62, Math.max(0.24, viewportWidth / 1440));

  useEffect(() => {
    let active = true;
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      let targetProfile: CreatorProfile | null = null;
      if (user) {
        const { data: own } = await supabase
          .from("creator_profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();
        if (own) targetProfile = own as CreatorProfile;
      }

      if (!targetProfile) {
        const { data: demo } = await supabase
          .from("creator_profiles")
          .select("*")
          .eq("id", DEMO_AANYA_ID)
          .single();
        targetProfile = demo as CreatorProfile;
      }

      const [{ data: hl }, { data: ps }, { data: pl }] = await Promise.all([
        supabase
          .from("creator_highlights")
          .select("*")
          .eq("creator_id", targetProfile.id)
          .order("sort_order", { ascending: true }),
        supabase
          .from("creator_posts")
          .select("*")
          .eq("creator_id", targetProfile.id)
          .order("sort_order", { ascending: true }),
        supabase
          .from("subscription_plans")
          .select("*")
          .eq("creator_id", targetProfile.id)
          .order("sort_order", { ascending: true }),
      ]);

      if (!active) return;
      setProfile(targetProfile);
      setThemeColor((targetProfile.theme_color as ThemeColorId) || "purple");
      setThemeFont((targetProfile.theme_font as ThemeFontId) || "geist");
      setHighlights((hl ?? []) as CreatorHighlight[]);
      setPosts((ps ?? []) as CreatorPost[]);
      setPlans((pl ?? []) as SubscriptionPlan[]);
    }
    load();
    return () => {
      active = false;
    };
  }, [supabase]);

  async function handleFinishAndEnterDashboard() {
    if (!profile) return;
    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user && profile.user_id === user.id) {
        await supabase
          .from("creator_profiles")
          .update({
            theme_color: themeColor,
            theme_font: themeFont,
            onboarding_completed: true,
          })
          .eq("id", profile.id);

        await supabase
          .from("account_directory")
          .update({ onboarding_completed: true })
          .eq("user_id", user.id);
      }

      router.push("/bookings");
    } finally {
      setSaving(false);
    }
  }

  const liveProfile = profile
    ? { ...profile, theme_color: themeColor, theme_font: themeFont }
    : null;

  return (
    <div className="min-h-screen bg-white px-6 py-10">
      <div className="mx-auto max-w-[1344px]">
        {/* Header matching Figma 1:1910 */}
        <div className="mb-10 text-center">
          <h1 className="font-[family-name:var(--font-inter)] text-[30px] font-bold tracking-[-0.02em] text-[#18171d]">
            Here&apos;s your website
          </h1>
          <p className="mt-2 font-[family-name:var(--font-inter)] text-[15px] text-[#5f5f69]">
            Preview and customize the look — you can always change this later.
          </p>
        </div>

        {/* Main Split matching Figma 3g (800px Browser Chrome + 512px Customize Panel) */}
        <div className="mx-auto grid max-w-[1344px] grid-cols-1 lg:grid-cols-[minmax(0,800px)_minmax(360px,512px)] gap-[24px] items-start justify-center">
          {/* Left: Browser Chrome (800x763) + Bottom Buttons (1:2492) */}
          <div className="flex flex-col gap-[38px]">
            <div className="w-full max-w-[800px] overflow-hidden rounded-[16px] border border-[#e2e0e6] bg-white shadow-[0px_8px_30px_rgba(0,0,0,0.06)]">
              <div className="flex h-[44px] items-center gap-2 border-b border-[#e2e0e6] bg-[#fafaf8] px-4">
                <div className="flex items-center gap-2">
                  <span className="size-[8px] rounded-full bg-[#d9d8de]" />
                  <span className="size-[8px] rounded-full bg-[#d9d8de]" />
                  <span className="size-[8px] rounded-full bg-[#d9d8de]" />
                </div>
                <div className="ml-2 rounded-[6px] border border-[#e2e0e6] bg-white px-3 py-1 text-[12px] font-medium text-[#5f5f69]">
                  creators.app/{liveProfile?.username || "aanya"}
                </div>
              </div>

              {/* Scrollable Browser Content: full 1440px Figma 1a cleanly scaled to ~0.554 inside 800px chrome */}
              <div
                ref={viewportRef}
                className="h-[719px] w-full overflow-y-auto overflow-x-hidden bg-white"
              >
                {liveProfile ? (
                  <div
                    style={{
                      height: `${Math.ceil(contentHeight * previewScale)}px`,
                    }}
                    className="relative w-full overflow-hidden"
                  >
                    <div
                      ref={contentRef}
                      style={{
                        width: "1440px",
                        transform: `scale(${previewScale})`,
                        transformOrigin: "top left",
                      }}
                    >
                      <CreatorSiteView
                        profile={liveProfile}
                        highlights={highlights}
                        posts={posts}
                        plans={plans}
                        compactPreview
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center text-[14px] text-[#5f5f69]">
                    Loading your website preview...
                  </div>
                )}
              </div>
            </div>

            {/* Bottom CTA Row (Figma 1:2492) */}
            <div className="flex flex-wrap items-center gap-[17px]">
              <button
                type="button"
                onClick={handleFinishAndEnterDashboard}
                disabled={saving}
                className="flex h-[64px] w-full sm:w-[278px] items-center justify-center rounded-[10px] bg-[#18171d] px-6 text-[16px] font-semibold text-white hover:bg-[#2b2933] transition-colors cursor-pointer"
              >
                {saving ? "Saving..." : "Launch my website"}
              </button>
              <Link
                href={`/${liveProfile?.username || "aanya"}`}
                className="flex h-[64px] w-full sm:w-[217px] items-center justify-center rounded-[10px] border border-[#e2e0e6] bg-white px-6 text-[16px] font-semibold text-[#353241] hover:bg-[#fafaf8] transition-colors"
              >
                Open live site
              </Link>
            </div>
          </div>

          {/* Right: Customize Panel (512x574) + Feature Checklist Card (512x172) flush with 763px Browser Chrome */}
          <div className="flex flex-col gap-[17px] w-full max-w-[512px]">
            <div className="min-h-[574px] rounded-[16px] border border-[#e2e0e6] bg-white p-[29px] shadow-[0px_4px_12px_rgba(0,0,0,0.03)]">
              <h2 className="text-[20px] font-semibold text-[#18171d]">Make it yours</h2>
              <p className="mt-1.5 text-[14px] text-[#5f5f69]">
                Pick a look for your site. You can change this anytime.
              </p>

              {/* Color Swatches */}
              <div className="mt-6">
                <label className="text-[14px] font-semibold text-[#353241]">Color</label>
                <div className="mt-3 flex items-center gap-4">
                  {THEME_COLORS.map((c) => {
                    const selected = themeColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setThemeColor(c.id)}
                        className="flex flex-col items-center gap-1.5 cursor-pointer"
                      >
                        <span
                          style={{ backgroundColor: c.hex }}
                          className={`flex size-[48px] items-center justify-center rounded-[10px] transition-all ${
                            selected
                              ? "ring-2 ring-offset-2 ring-[#18171d]"
                              : "hover:scale-105"
                          }`}
                        >
                          {selected && <span className="size-2.5 rounded-full bg-white" />}
                        </span>
                        <span className="text-[12px] font-medium text-[#353241]">
                          {c.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Rows */}
              <div className="mt-6">
                <label className="text-[14px] font-semibold text-[#353241]">Font</label>
                <div className="mt-3 flex flex-col gap-2.5">
                  {THEME_FONTS.map((f) => {
                    const selected = themeFont === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setThemeFont(f.id)}
                        style={{ fontFamily: f.cssFamily }}
                        className={`flex h-[46px] w-full items-center gap-3 rounded-[10px] border px-4 text-left transition-colors cursor-pointer ${
                          selected
                            ? "border-[#18171d] bg-[#f5f6f9]"
                            : "border-[#e2e0e6] bg-white hover:bg-[#fafaf8]"
                        }`}
                      >
                        <span className="text-[18px] font-semibold text-[#18171d]">Aa</span>
                        <span className="text-[14px] font-medium text-[#353241]">
                          {f.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Frame 4 Checklist (512x172) */}
            <div className="min-h-[172px] rounded-[16px] border border-[#e2e0e6] bg-white p-[29px] flex flex-col justify-center gap-[20px]">
              <div className="flex items-center gap-3 text-[15px] font-medium text-[#353241]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/4a61abf872110228.svg" alt="" className="size-[19px]" />
                <span>Post exclusive content for your subscribers</span>
              </div>
              <div className="flex items-center gap-3 text-[15px] font-medium text-[#353241]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/578494bcb125dbc1.svg" alt="" className="size-[19px]" />
                <span>Sell memberships &amp; one-off unlocks</span>
              </div>
              <div className="flex items-center gap-3 text-[15px] font-medium text-[#353241]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/29956343e5def63c.svg" alt="" className="size-[19px]" />
                <span>Replace every other bio link with this one</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
