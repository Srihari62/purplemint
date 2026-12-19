"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getThemeColor, getThemeFont } from "@/lib/theme";
import type {
  CreatorHighlight,
  CreatorPost,
  CreatorProfile,
  PollOption,
  SubscriptionPlan,
} from "@/lib/types";

interface CreatorSiteViewProps {
  profile: CreatorProfile;
  highlights: CreatorHighlight[];
  posts: CreatorPost[];
  plans: SubscriptionPlan[];
  compactPreview?: boolean;
}

export function CreatorSiteView({
  profile,
  highlights,
  posts: initialPosts,
  plans,
  compactPreview = false,
}: CreatorSiteViewProps) {
  const supabase = createClient();
  const color = getThemeColor(profile.theme_color);
  const font = getThemeFont(profile.theme_font);

  const [activeNav, setActiveNav] = useState<"home" | "exclusive">("home");
  const [filter, setFilter] = useState<"all" | "members" | "public">("all");
  const [bioExpanded, setBioExpanded] = useState(false);
  const [expandedPostIds, setExpandedPostIds] = useState<string[]>([]);
  const [posts, setPosts] = useState<CreatorPost[]>(initialPosts);
  const [votedPolls, setVotedPolls] = useState<Record<string, string>>({});
  const [unlockedPostIds, setUnlockedPostIds] = useState<string[]>([]);
  const [reminderSet, setReminderSet] = useState(false);

  const [connectOpen, setConnectOpen] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryType, setEnquiryType] = useState<"fan" | "brand" | "general">("general");
  const [enquiryName, setEnquiryName] = useState("");
  const [enquiryEmail, setEnquiryEmail] = useState("");
  const [enquiryMessage, setEnquiryMessage] = useState("");
  const [enquirySent, setEnquirySent] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [joinedPlanIds, setJoinedPlanIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [promoIndex, setPromoIndex] = useState(0);

  const promos = [
    {
      badge: "UPCOMING EVENT",
      title: "Live Q&A: Building a Slow Morning Routine",
      subtitle: "Sun, Aug 24 · 7:00 PM",
      cta: reminderSet ? "Reminder set ✓" : "Set Reminder",
      action: () => {
        setReminderSet(true);
        showToast("Reminder set for Live Q&A");
      },
    },
    {
      badge: "1:1 SESSIONS",
      title: "Book a 1:1 Video or Voice Call",
      subtitle: "Open weekly slots · Instant booking request",
      cta: "Book Call",
      href: `/book/${profile.username}`,
    },
    {
      badge: "BRAND COLLABS",
      title: "Partner with Maya Chen",
      subtitle: "Wellness, yoga & mindful lifestyle campaigns",
      cta: "Send Brief",
      action: () => {
        setEnquiryType("brand");
        setEnquiryOpen(true);
      },
    },
  ];

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (activeNav === "exclusive" && p.visibility === "public") return false;
      if (filter === "members") return p.visibility === "members" || p.visibility === "ppv";
      if (filter === "public") return p.visibility === "public";
      return true;
    });
  }, [activeNav, filter, posts]);

  async function handleVotePoll(postId: string, optionId: string) {
    if (votedPolls[postId]) return;
    setVotedPolls((prev) => ({ ...prev, [postId]: optionId }));

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId || !p.poll_options) return p;
        return {
          ...p,
          poll_options: p.poll_options.map((o) =>
            o.id === optionId ? { ...o, votes: o.votes + 1 } : o
          ),
        };
      })
    );

    if (!compactPreview) {
      await supabase.from("poll_votes").insert({
        post_id: postId,
        option_id: optionId,
      });
    }
  }

  async function handleSubmitEnquiry(e: React.FormEvent) {
    e.preventDefault();
    if (!enquiryName.trim() || !enquiryEmail.trim() || !enquiryMessage.trim()) return;

    if (!compactPreview) {
      await supabase.from("fan_enquiries").insert({
        creator_id: profile.id,
        sender_name: enquiryName.trim(),
        sender_email: enquiryEmail.trim(),
        enquiry_type: enquiryType,
        message: enquiryMessage.trim(),
      });
    }

    setEnquirySent(true);
    setTimeout(() => {
      setEnquiryOpen(false);
      setEnquirySent(false);
      setEnquiryName("");
      setEnquiryEmail("");
      setEnquiryMessage("");
      showToast("Enquiry sent to " + profile.display_name);
    }, 900);
  }

  function handleShare() {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(`${window.location.origin}/${profile.username}`);
    }
    showToast(`Copied creators.app/${profile.username}`);
  }

  return (
    <div
      style={{ fontFamily: font.cssFamily }}
      className="min-h-full bg-white text-[#353241] flex flex-col"
    >
      {/* Sticky Header (Figma 1:1923 — 72px desktop / scaled cleanly inside 3g preview) */}
      <header className="sticky top-0 z-20 flex h-[72px] w-full items-center justify-between border-b border-[#e2e0e6] bg-white px-6 lg:px-[80px]">
        <div className="flex items-center gap-[32px]">
          <button
            type="button"
            onClick={() => setActiveNav("home")}
            className={`relative py-5 text-[16px] font-semibold cursor-pointer ${
              activeNav === "home" ? "text-[#353241]" : "text-[#5f5f69]"
            }`}
          >
            Home
            {activeNav === "home" && (
              <span className="absolute bottom-3 left-0 right-0 h-[2px] rounded-full bg-[#353241]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveNav("exclusive")}
            className={`relative py-5 text-[16px] font-semibold cursor-pointer ${
              activeNav === "exclusive" ? "text-[#353241]" : "text-[#5f5f69]"
            }`}
          >
            Exclusive
            {activeNav === "exclusive" && (
              <span className="absolute bottom-3 left-0 right-0 h-[2px] rounded-full bg-[#353241]" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/auth"
            className="text-[16px] font-semibold text-[#353241] hover:opacity-75 px-2 py-1"
          >
            Log In
          </Link>
          <button
            type="button"
            onClick={() => plans[0] && setSelectedPlan(plans[0])}
            style={{ backgroundColor: color.hex }}
            className="flex h-[46px] items-center justify-center rounded-[8px] px-6 text-[16px] font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            Join
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex size-[38px] items-center justify-center rounded-full bg-[#fafaf8] border border-[#e2e0e6] hover:bg-[#f1f0ec] cursor-pointer"
            aria-label="Share page"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/6392c82374305543.svg" alt="" className="size-[16px]" />
          </button>
        </div>
      </header>

      {/* 3-Column Body matching exact Figma 1440px (384px | 1fr | 300px) */}
      <div
        className={`mx-auto grid w-full max-w-[1440px] flex-1 gap-[24px] px-6 lg:px-[80px] py-[28px] ${
          compactPreview
            ? "grid-cols-[384px_1fr_300px]"
            : "grid-cols-1 lg:grid-cols-[384px_1fr_300px]"
        }`}
      >
        {/* Column 1: Profile + Highlights */}
        <aside
          className={`flex flex-col gap-[24px] self-start ${
            compactPreview ? "" : "lg:sticky lg:top-[92px]"
          }`}
        >
          <div className="overflow-hidden rounded-[24px] bg-[#f1f0ec]">
            <div className="relative h-[400px] w-full overflow-hidden rounded-[24px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.hero_image_url || "/assets/c3c26e70da48ecd9.png"}
                alt=""
                className="size-full object-cover"
              />
            </div>

            <div className="-mt-[54px] relative z-10 flex flex-col items-center px-[22px] pb-[24px] text-center">
              <div
                style={{ borderColor: color.hex }}
                className="size-[108px] overflow-hidden rounded-full border-[3px] bg-white p-[3px] shadow-sm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={profile.avatar_url || "/assets/0fe9eb7a14a09cbb.png"}
                  alt={profile.display_name}
                  className="size-full rounded-full object-cover"
                />
              </div>

              <div className="mt-2.5 flex items-center gap-1.5">
                <h1 className="text-[22px] font-semibold text-[#353241]">
                  {profile.display_name}
                </h1>
                {profile.verified && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src="/assets/f9cfaec1ef94c21d.svg" alt="Verified" className="size-[18px]" />
                )}
              </div>

              <p className="mt-2 text-[14px] leading-[1.45] text-[#5f5f69]">
                {bioExpanded ? profile.bio : `${profile.bio.slice(0, 125)}${profile.bio.length > 125 ? " " : ""}`}
                {profile.bio.length > 125 && (
                  <button
                    type="button"
                    onClick={() => setBioExpanded((v) => !v)}
                    style={{ color: color.hex }}
                    className="font-semibold cursor-pointer hover:underline"
                  >
                    {bioExpanded ? "see less" : "see more"}
                  </button>
                )}
              </p>

              <div className="mt-4 flex w-full gap-2.5 relative">
                <button
                  type="button"
                  onClick={() => setEnquiryOpen(true)}
                  style={{ backgroundColor: color.hex }}
                  className="flex h-[48px] flex-1 items-center justify-center rounded-[8px] px-3 text-[15px] font-semibold text-white hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  Send Enquiry
                </button>
                <div className="relative flex-1">
                  <button
                    type="button"
                    onClick={() => setConnectOpen((v) => !v)}
                    className="flex h-[48px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#e2e0e6] bg-white px-3 text-[15px] font-semibold text-[#353241] hover:bg-[#fafaf8] cursor-pointer"
                  >
                    <span>Connect</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/assets/4324903c446e2b72.svg" alt="" className="size-[14px]" />
                  </button>

                  {connectOpen && (
                    <div className="absolute right-0 top-[40px] z-30 w-[180px] rounded-[12px] border border-[#e2e0e6] bg-white p-1.5 shadow-lg text-left">
                      <Link
                        href={`/book/${profile.username}`}
                        className="block rounded-[8px] px-3 py-2 text-[12px] font-medium text-[#18171d] hover:bg-[#f5f6f9]"
                      >
                        Book a 1:1 Call
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setConnectOpen(false);
                          setEnquiryType("brand");
                          setEnquiryOpen(true);
                        }}
                        className="w-full text-left rounded-[8px] px-3 py-2 text-[12px] font-medium text-[#18171d] hover:bg-[#f5f6f9] cursor-pointer"
                      >
                        Brand Collaboration
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConnectOpen(false);
                          handleShare();
                        }}
                        className="w-full text-left rounded-[8px] px-3 py-2 text-[12px] font-medium text-[#5f5f69] hover:bg-[#f5f6f9] cursor-pointer"
                      >
                        Copy Profile Link
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Highlights Card matching Figma 1:1950 */}
          <div className="rounded-[16px] bg-[#f1f0ec] p-3.5">
            <h2 className="mb-3 text-[18px] font-semibold text-[#353241]">Highlights</h2>
            <div className="grid grid-cols-6 gap-2">
              {highlights.slice(0, 6).map((h) => (
                <div key={h.id} className="flex flex-col items-center gap-1.5 min-w-0">
                  <div className="aspect-square w-full overflow-hidden rounded-[8px] bg-[#e5e3de] border border-white/60">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={h.image_url}
                      alt={h.label}
                      className="size-full object-cover"
                    />
                  </div>
                  <span className="w-full truncate text-center text-[11px] font-medium text-[#5f5f69]">
                    {h.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Column 2: Posts Feed matching Figma 1:1971 */}
        <main className="flex flex-col gap-4 min-w-0">
          {/* Exact 3 Filter Pills from Figma 1:1972 */}
          <div className="flex items-center gap-2.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "members", label: "Members Only" },
                { id: "public", label: "Public" },
              ] as const
            ).map((pill) => {
              const active = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilter(pill.id)}
                  className={`rounded-full px-4 py-2 text-[14px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#353241] text-white"
                      : "border border-[#e2e0e6] bg-white text-[#5f5f69] hover:bg-[#fafaf8]"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <p className="text-[16px] font-semibold text-[#353241] pt-1">Recent</p>

          <div className="flex flex-col divide-y divide-[#e2e0e6]">
            {filteredPosts.map((post) => {
              const unlocked =
                post.visibility === "public" ||
                unlockedPostIds.includes(post.id) ||
                joinedPlanIds.length > 0;
              const isExpanded = expandedPostIds.includes(post.id);

              return (
                <article
                  key={post.id}
                  className="py-5 first:pt-1 flex flex-col gap-3"
                >
                  {/* Meta Header row (Pinned + time OR time + badge) */}
                  <div className="flex items-center justify-between text-[13px] text-[#6c6c77]">
                    <div className="flex items-center gap-2.5">
                      {post.is_pinned && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#6c6c77]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src="/assets/0bb8435d341f876d.svg" alt="" className="size-3.5" />
                          <span>Pinned</span>
                        </span>
                      )}
                      <span>{post.time_label}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {post.is_new && (
                        <span className="rounded-[5px] bg-[#e6ecff] px-2.5 py-0.5 text-[11px] font-semibold text-[#3753ca]">
                          New Post
                        </span>
                      )}
                      {post.visibility === "ppv" && (
                        <span className="inline-flex items-center gap-1 rounded-[5px] bg-[#fce9e9] px-2.5 py-0.5 text-[11px] font-semibold text-[#9c2227]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src="/assets/024c7329828899b1.svg" alt="" className="size-3" />
                          PPV · ₹{post.ppv_price_inr}
                        </span>
                      )}
                      {post.visibility === "members" && (
                        <span className="inline-flex items-center gap-1 rounded-[5px] bg-[#f5f6f9] px-2.5 py-0.5 text-[11px] font-semibold text-[#353241]">
                          Members Only
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Post Media Variants matching Figma 1a */}
                  {post.post_type === "carousel" && post.media_urls.length >= 4 && (
                    <div className="grid grid-cols-[1.38fr_1fr] gap-[4px] overflow-hidden rounded-[14px] bg-white h-[330px]">
                      <div className="relative overflow-hidden bg-[#d0cecb]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.media_urls[0]}
                          alt=""
                          className="size-full object-cover"
                        />
                      </div>
                      <div className="grid grid-cols-2 grid-rows-2 gap-[4px]">
                        {[1, 2, 3, 4].map((slotIdx) => {
                          const src = post.media_urls[slotIdx] || post.media_urls[0];
                          const isLast = slotIdx === 4 && post.media_urls.length > 4;
                          const extraCount = post.media_urls.length - 4;
                          return (
                            <div key={slotIdx} className="relative overflow-hidden bg-[#d0cecb]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={src} alt="" className="size-full object-cover" />
                              {isLast && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                                  <span className="text-[28px] font-semibold text-white">
                                    +{extraCount}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {post.post_type === "photo" && post.media_urls.length >= 3 && (
                    <div className="grid grid-cols-[1.38fr_1fr] gap-[4px] overflow-hidden rounded-[14px] bg-white h-[330px]">
                      <div className="overflow-hidden bg-[#d0cecb]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={post.media_urls[0]} alt="" className="size-full object-cover" />
                      </div>
                      <div className="grid grid-rows-2 gap-[3px]">
                        <div className="overflow-hidden bg-[#d0cecb]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={post.media_urls[1]} alt="" className="size-full object-cover" />
                        </div>
                        <div className="overflow-hidden bg-[#d0cecb]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={post.media_urls[2]} alt="" className="size-full object-cover" />
                        </div>
                      </div>
                    </div>
                  )}

                  {(post.post_type === "video_portrait" || post.post_type === "video_landscape") &&
                    post.media_urls.length > 0 && (
                      <div
                        className={`relative overflow-hidden rounded-[12px] bg-[#242429] ${
                          post.post_type === "video_portrait"
                            ? "mx-auto w-[200px] h-[310px]"
                            : "w-full h-[220px]"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.media_urls[0]}
                          alt=""
                          className={`size-full object-cover ${!unlocked ? "blur-md opacity-60" : "opacity-85"}`}
                        />
                        {!unlocked ? (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-4 text-center text-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/assets/024c7329828899b1.svg" alt="" className="size-6 invert mb-2" />
                            <p className="text-[13px] font-semibold">
                              Unlock for ₹{post.ppv_price_inr}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setUnlockedPostIds((prev) => [...prev, post.id]);
                                showToast(`Unlocked for ₹${post.ppv_price_inr}`);
                              }}
                              style={{ backgroundColor: color.hex }}
                              className="mt-2.5 rounded-[8px] px-3.5 py-1.5 text-[12px] font-semibold text-white cursor-pointer"
                            >
                              Unlock now
                            </button>
                          </div>
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="flex size-10 items-center justify-center rounded-full bg-white/90 shadow-md">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src="/assets/ef4bb5318a7e9f22.svg" alt="Play" className="size-4 ml-0.5" />
                            </div>
                            {post.duration_label && (
                              <span className="absolute bottom-2.5 right-2.5 rounded bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                                {post.duration_label}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                  {/* Caption / Text */}
                  {post.post_type === "text" && post.caption.length > 140 && !isExpanded ? (
                    <div>
                      <p className="text-[15.5px] font-medium leading-[1.5] text-[#353241]">
                        {post.caption.slice(0, 145)}...
                      </p>
                      <button
                        type="button"
                        onClick={() => setExpandedPostIds((prev) => [...prev, post.id])}
                        className="mt-1 text-[13px] font-semibold text-[#18171d] hover:underline cursor-pointer"
                      >
                        see more
                      </button>
                    </div>
                  ) : (
                    <p className="text-[15.5px] font-medium leading-[1.5] text-[#353241]">
                      {post.caption}
                    </p>
                  )}

                  {/* Poll */}
                  {post.post_type === "poll" && post.poll_options && (
                    <PollBlock
                      options={post.poll_options}
                      votedOptionId={votedPolls[post.id]}
                      accentHex={color.hex}
                      accentSoft={color.softHex}
                      onVote={(optId) => handleVotePoll(post.id, optId)}
                    />
                  )}
                </article>
              );
            })}
          </div>
        </main>

        {/* Column 3: Purple Upcoming Event Carousel + Subscriptions */}
        <aside className="flex flex-col gap-5">
          {/* Announcement Banner matching Figma 1:2402 */}
          <div className="flex flex-col items-center gap-2.5">
            <div
              style={{
                backgroundImage: `linear-gradient(137deg, ${color.hex} 0%, #1f192f 72%)`,
              }}
              className="relative w-full overflow-hidden rounded-[20px] p-5 text-white flex flex-col justify-between min-h-[280px]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 size-[210px] rounded-full bg-white/10"
              />
              <span className="relative inline-flex w-fit items-center gap-2 rounded-[8px] bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold tracking-wide backdrop-blur-xs">
                <span className="size-2 rounded-full bg-[#ff5b7f]" />
                {promos[promoIndex].badge}
              </span>

              <div className="relative mt-auto pt-6">
                <h3 className="text-[18px] font-semibold leading-[1.3]">
                  {promos[promoIndex].title}
                </h3>
                <p className="mt-1.5 text-[13px] text-white/75">
                  {promos[promoIndex].subtitle}
                </p>

                {promos[promoIndex].href ? (
                  <Link
                    href={promos[promoIndex].href!}
                    className="mt-4 inline-flex w-fit items-center rounded-[8px] bg-white px-4 py-2 text-[13px] font-semibold text-[#353241]"
                  >
                    {promos[promoIndex].cta}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={promos[promoIndex].action}
                    className="mt-4 inline-flex w-fit items-center rounded-[8px] bg-white px-4 py-2 text-[13px] font-semibold text-[#353241] cursor-pointer"
                  >
                    {promos[promoIndex].cta}
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {promos.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPromoIndex(i)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === promoIndex ? "w-4 bg-[#353241]" : "w-1.5 bg-[#d0cecb]"
                  }`}
                  aria-label={`Slide ${i + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Subscriptions */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold text-[#353241]">Subscriptions</h2>
              <button
                type="button"
                onClick={() => plans[0] && setSelectedPlan(plans[0])}
                className="text-[13px] font-semibold text-[#18171d] hover:underline cursor-pointer"
              >
                View all ›
              </button>
            </div>

            {plans.map((plan) => {
              const joined = joinedPlanIds.includes(plan.id);
              return (
                <div
                  key={plan.id}
                  className="rounded-[16px] border border-[#e2e0e6] bg-[#f1f0ec] p-[20px] flex flex-col gap-2"
                >
                  <p className="text-[15px] font-semibold text-[#353241]">{plan.name}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-[24px] font-semibold text-[#353241]">
                      ₹{plan.price_inr.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[13px] text-[#6c6c77]">/mo</span>
                  </div>
                  <p className="text-[13px] text-[#5f5f69]">{plan.description}</p>
                  <button
                    type="button"
                    onClick={() => !joined && setSelectedPlan(plan)}
                    style={!joined ? { backgroundColor: color.hex } : undefined}
                    className={`mt-2 h-[46px] w-full rounded-[8px] text-[15px] font-semibold cursor-pointer ${
                      joined
                        ? "bg-[#e5e5e8] text-[#353241]"
                        : "text-white hover:opacity-90"
                    }`}
                  >
                    {joined ? "Subscribed ✓" : "Subscribe"}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-1">
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 rounded-full border border-[#e2e0e6] bg-white px-4 py-2 text-[13px] font-medium text-[#353241] shadow-sm hover:bg-[#fafaf8]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/0a6f956d6cf6bbc4.svg" alt="" className="size-3.5" />
              <span>Create your own website</span>
            </Link>
          </div>
        </aside>
      </div>

      {/* Footer matching Figma 1:2445 */}
      <footer className="border-t border-[#e2e0e6] bg-white px-6 lg:px-[80px] py-6 mt-8">
        <div className="mx-auto max-w-[1280px] flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#5f5f69]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/27b320e25d818e09.svg" alt="" className="size-3.5" />
              <span>Powered by Creators.app</span>
            </div>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/c94f218a01f7471c.svg" alt="Instagram" className="size-4 opacity-80" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/319ebd4a8e175bd0.svg" alt="YouTube" className="size-4 opacity-80" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/dcd20885dd7dacc6.svg" alt="X" className="size-4 opacity-80" />
              <span className="text-[12px] font-semibold text-[#353241]">2.4K Subscribers</span>
            </div>
          </div>
          <div className="h-px w-full bg-[#f0eeeb]" />
          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#6c6c77]">
            <span>© 2026 {profile.display_name} · creators.app/{profile.username}</span>
            <Link
              href="/auth"
              className="rounded-[6px] border border-[#e2e0e6] bg-[#f1f0ec] px-3 py-1.5 font-semibold text-[#353241] hover:bg-[#e5e3de]"
            >
              Create your own website
            </Link>
          </div>
        </div>
      </footer>

      {/* Send Enquiry Modal */}
      {enquiryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <form
            onSubmit={handleSubmitEnquiry}
            className="w-full max-w-[440px] rounded-[16px] bg-white p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-[#18171d]">
                Send Enquiry to {profile.display_name}
              </h3>
              <button
                type="button"
                onClick={() => setEnquiryOpen(false)}
                className="text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="flex gap-2">
              {(["general", "fan", "brand"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setEnquiryType(t)}
                  className={`flex-1 rounded-[8px] border py-2 text-[12px] font-semibold capitalize cursor-pointer ${
                    enquiryType === t
                      ? "border-[#18171d] bg-[#18171d] text-white"
                      : "border-[#e2e0e6] bg-white text-[#353241]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              value={enquiryName}
              onChange={(e) => setEnquiryName(e.target.value)}
              placeholder="Your name"
              className="h-[46px] rounded-[8px] border border-[#e2e0e6] px-3.5 text-[14px] focus:border-[#18171d] focus:outline-none"
            />
            <input
              type="email"
              required
              value={enquiryEmail}
              onChange={(e) => setEnquiryEmail(e.target.value)}
              placeholder="you@email.com"
              className="h-[46px] rounded-[8px] border border-[#e2e0e6] px-3.5 text-[14px] focus:border-[#18171d] focus:outline-none"
            />
            <textarea
              required
              rows={3}
              value={enquiryMessage}
              onChange={(e) => setEnquiryMessage(e.target.value)}
              placeholder="Share what you'd like help with or collaboration details..."
              className="rounded-[8px] border border-[#e2e0e6] p-3.5 text-[14px] focus:border-[#18171d] focus:outline-none"
            />
            <button
              type="submit"
              style={{ backgroundColor: color.hex }}
              className="h-[44px] rounded-[8px] text-[14px] font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              {enquirySent ? "Sent ✓" : "Send Enquiry"}
            </button>
          </form>
        </div>
      )}

      {/* Subscription Checkout Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-[420px] rounded-[16px] bg-white p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-[#18171d]">
                Join {selectedPlan.name}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-[14px] text-[#5f5f69]">{selectedPlan.description}</p>
            <div className="rounded-[10px] bg-[#f5f6f9] p-4 flex items-center justify-between">
              <span className="text-[14px] font-medium text-[#353241]">Monthly membership</span>
              <span className="text-[16px] font-bold text-[#18171d]">
                ₹{selectedPlan.price_inr.toLocaleString("en-IN")}/mo
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setJoinedPlanIds((prev) => [...prev, selectedPlan.id]);
                showToast(`Joined ${selectedPlan.name}!`);
                setSelectedPlan(null);
              }}
              style={{ backgroundColor: color.hex }}
              className="h-[44px] rounded-[8px] text-[14px] font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              Confirm Membership
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-[10px] bg-[#1a9e58] px-4 py-2.5 text-[13px] font-semibold text-white shadow-[0_8px_24px_rgba(26,158,88,0.35)]">
          <span>✓</span>
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

function PollBlock({
  options,
  votedOptionId,
  accentHex,
  accentSoft,
  onVote,
}: {
  options: PollOption[];
  votedOptionId?: string;
  accentHex: string;
  accentSoft: string;
  onVote: (id: string) => void;
}) {
  const total = options.reduce((acc, o) => acc + o.votes, 0);

  return (
    <div className="flex flex-col gap-2">
      {options.map((opt) => {
        const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
        const picked = votedOptionId === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onVote(opt.id)}
            style={picked ? { borderColor: accentHex, backgroundColor: accentSoft } : undefined}
            className="relative overflow-hidden rounded-[10px] border border-[#e2e0e6] bg-[#fafaf8] px-3.5 py-2.5 text-left transition-colors hover:border-[#353241] cursor-pointer"
          >
            {votedOptionId && (
              <div
                style={{ width: `${pct}%`, backgroundColor: picked ? accentSoft : "#eceae6" }}
                className="absolute inset-y-0 left-0 transition-all duration-300"
              />
            )}
            <div className="relative flex items-center justify-between text-[13px]">
              <span className="font-medium text-[#18171d]">{opt.label}</span>
              {votedOptionId && (
                <span className="font-semibold text-[#353241]">{pct}%</span>
              )}
            </div>
          </button>
        );
      })}
      <p className="text-[11px] text-[#8a8a96]">
        {total.toLocaleString("en-IN")} votes {votedOptionId ? "· Thanks for voting!" : "· Tap to vote"}
      </p>
    </div>
  );
}
