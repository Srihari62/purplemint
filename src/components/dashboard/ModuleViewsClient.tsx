"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/dashboard/DashboardShell";
import type { CallBooking, CreatorProfile } from "@/lib/types";

export type DashboardModuleKey =
  | "home"
  | "messages"
  | "analytics"
  | "brands"
  | "dm-automation"
  | "scheduling"
  | "wallet"
  | "learn";

interface ModuleViewsClientProps {
  moduleKey: DashboardModuleKey;
  title: string;
  description: string;
}

export function ModuleViewsClient({
  moduleKey,
  title,
  description,
}: ModuleViewsClientProps) {
  const { profile, bookings } = useWorkspace();
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  return (
    <div className="mx-auto max-w-[1180px] px-8 py-8 flex flex-col gap-6">
      {moduleKey === "home" && (
        <HomeView profile={profile} bookings={bookings} notify={notify} />
      )}
      {moduleKey === "messages" && (
        <MessagesView profile={profile} notify={notify} />
      )}
      {moduleKey === "analytics" && <AnalyticsView />}
      {moduleKey === "brands" && <BrandsView notify={notify} />}
      {moduleKey === "dm-automation" && <DmAutomationView notify={notify} />}
      {moduleKey === "scheduling" && (
        <SchedulingView title={title} description={description} notify={notify} />
      )}
      {moduleKey === "wallet" && <WalletView notify={notify} />}
      {moduleKey === "learn" && (
        <LearnView profile={profile} notify={notify} />
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-[12px] bg-[#1a9e58] px-5 py-3 text-[13px] font-medium text-white shadow-[0_10px_28px_rgba(26,158,88,0.35)]">
          <span>✓</span>
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. HOME (/dashboard)                                                       */
/* -------------------------------------------------------------------------- */
function HomeView({
  profile,
  bookings,
  notify,
}: {
  profile: CreatorProfile;
  bookings: CallBooking[];
  notify: (msg: string) => void;
}) {
  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const upcomingCount = bookings.filter((b) => b.status === "upcoming").length;

  const kpis = [
    { label: "Total subscribers", value: "2,418", delta: "+142 this week", positive: true },
    { label: "October revenue", value: "₹48,900", delta: "+18% vs Sep", positive: true },
    { label: "Pending call requests", value: String(pendingCount), delta: "Respond within 48h", positive: false },
    { label: "Upcoming 1:1 calls", value: String(upcomingCount), delta: "Next call Today · 4:00 PM", positive: true },
  ];

  const recentActivity = [
    {
      title: "Priya Sharma requested a 30 min Video call",
      meta: "Thu, Oct 8 · ₹1,500 held safely in escrow",
      badge: "Needs action",
      badgeTone: "bg-[#fff4e5] text-[#b06810]",
      href: "/bookings",
    },
    {
      title: "Zomato shared a 2-reel campaign brief via AI screening",
      meta: "Budget confirmed ₹12,000 + hamper · Oct 20 launch",
      badge: "Brand brief",
      badgeTone: "bg-[#f1edff] text-[#592eff]",
      href: "/brands",
    },
    {
      title: "14 new members joined Inner Circle (₹599/mo)",
      meta: "Triggered from 'Sunday market haul' pinned carousel",
      badge: "+₹8,386",
      badgeTone: "bg-[#eaf7ef] text-[#1a9e58]",
      href: "/wallet",
    },
    {
      title: 'Instagram DM flow "YOGA" sent 64 bio links',
      meta: "38% click-through rate in the last 24 hours",
      badge: "Active",
      badgeTone: "bg-[#f5f6f9] text-[#353241]",
      href: "/dm-automation",
    },
  ];

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">
            Welcome back, {profile.first_name || "Aanya"}
          </h1>
          <p className="mt-0.5 text-[14px] text-[#5f5f69]">
            Here’s what’s happening across your creator site, 1:1 calls, and brand pipeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/${profile.username}`}
            className="rounded-[10px] border border-[#e2e0e6] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#18171d] hover:bg-[#fafaf8]"
          >
            Open live site ↗
          </Link>
          <Link
            href="/preview"
            className="rounded-[10px] border border-[#e2e0e6] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#18171d] hover:bg-[#fafaf8]"
          >
            Customize website
          </Link>
          <Link
            href="/bookings"
            className="rounded-[10px] bg-[#18171d] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2b2933]"
          >
            Manage calls →
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-b border-[#ededed] pb-6">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="rounded-[14px] border border-[#e2e0e6] bg-white p-4 flex flex-col gap-3"
          >
            <div className="rounded-[8px] bg-[#f5f6f9] p-3">
              <p className="text-[12px] font-medium text-[#5f5f69]">{item.label}</p>
              <p className="mt-1 text-[22px] font-bold text-[#18171d]">{item.value}</p>
            </div>
            <p
              className={`text-[12px] font-medium ${
                item.positive ? "text-[#1a9e58]" : "text-[#b06810]"
              }`}
            >
              {item.delta}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="flex flex-col gap-5">
          <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#18171d]">Recent Activity</h2>
              <Link
                href="/analytics"
                className="text-[12px] font-semibold text-[#592eff] hover:underline"
              >
                View analytics ›
              </Link>
            </div>

            <div className="divide-y divide-[#f0eeeb]">
              {recentActivity.map((act) => (
                <Link
                  key={act.title}
                  href={act.href}
                  className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1 hover:opacity-85 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#18171d] truncate">{act.title}</p>
                    <p className="mt-0.5 text-[12px] text-[#5f5f69] truncate">{act.meta}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${act.badgeTone}`}
                  >
                    {act.badge}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              href="/scheduling"
              className="rounded-[14px] border border-[#e2e0e6] bg-[#fafaf8] p-5 hover:border-[#18171d]/40 transition-colors flex flex-col gap-1.5"
            >
              <span className="text-[11px] font-semibold tracking-[0.5px] text-[#592eff]">
                CONTENT PIPELINE
              </span>
              <p className="text-[15px] font-semibold text-[#18171d]">3 scheduled drops this week</p>
              <p className="text-[12px] text-[#5f5f69]">
                Next up: Sunday Morning Mobility Flow (Members Only) →
              </p>
            </Link>
            <Link
              href="/wallet"
              className="rounded-[14px] border border-[#e2e0e6] bg-[#fafaf8] p-5 hover:border-[#18171d]/40 transition-colors flex flex-col gap-1.5"
            >
              <span className="text-[11px] font-semibold tracking-[0.5px] text-[#1a9e58]">
                PAYOUT READY
              </span>
              <p className="text-[15px] font-semibold text-[#18171d]">₹34,850 available</p>
              <p className="text-[12px] text-[#5f5f69]">
                Instant settlement to HDFC •••• 4821 →
              </p>
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-[16px] bg-[#18171d] p-5 text-white flex flex-col gap-3">
            <span className="w-fit rounded-full bg-[#2e2d34] px-2.5 py-1 text-[11px] font-medium text-[#c8c7d0]">
              Membership Snapshot
            </span>
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#c8c7d0]">Community · ₹199/mo</span>
                <span className="font-semibold">148 members</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#c8c7d0]">Inner Circle · ₹599/mo</span>
                <span className="font-semibold">42 members</span>
              </div>
            </div>
            <div className="border-t border-white/10 pt-3 flex items-center justify-between text-[13px]">
              <span className="text-[#c8c7d0]">Monthly recurring</span>
              <span className="text-[16px] font-bold">₹54,610</span>
            </div>
          </div>

          <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-3">
            <h3 className="text-[14px] font-semibold text-[#18171d]">Share your link</h3>
            <p className="text-[12px] text-[#5f5f69]">
              Send fans and brand managers directly to your bio storefront.
            </p>
            <div className="flex items-center gap-2 rounded-[10px] bg-[#f5f6f9] pl-3 pr-1.5 py-1.5">
              <span className="flex-1 truncate text-[13px] font-medium text-[#18171d]">
                creators.app/{profile.username}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    navigator.clipboard?.writeText(`${window.location.origin}/${profile.username}`);
                  }
                  notify("Creator link copied");
                }}
                className="rounded-[8px] border border-[#e2e0e6] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. MESSAGES (/messages)                                                    */
/* -------------------------------------------------------------------------- */
interface MessageThread {
  id: string;
  sender: string;
  handle: string;
  tag?: string;
  unread: boolean;
  time: string;
  preview: string;
  messages: { from: "them" | "me"; text: string; time: string }[];
}

const INITIAL_THREADS: MessageThread[] = [
  {
    id: "m1",
    sender: "Priya Sharma",
    handle: "@priya.wellness",
    tag: "Fan Call",
    unread: true,
    time: "10m ago",
    preview: "Quick question before Thursday’s 1:1 session!",
    messages: [
      {
        from: "them",
        text: "Hi! Just booked the Thursday 4:00 PM Video session. Should I prepare my draft class plan beforehand?",
        time: "11:42 AM",
      },
      {
        from: "me",
        text: "Yes! Bring 2–3 class outlines or notes and we’ll refine the pacing live.",
        time: "11:46 AM",
      },
      {
        from: "them",
        text: "Quick question before Thursday’s 1:1 session — can we spend 10 mins on studio lighting too?",
        time: "11:51 AM",
      },
    ],
  },
  {
    id: "m2",
    sender: "Zomato Partnerships",
    handle: "@zomato · Brand Deal",
    tag: "₹12,000 Brief",
    unread: true,
    time: "45m ago",
    preview: "Sending over the October protein bowl campaign brief.",
    messages: [
      {
        from: "them",
        text: "Hey! Loved your morning routine series. We’re launching protein-rich weekday bowls on Oct 20 and would love 2 Instagram Reels.",
        time: "10:15 AM",
      },
      {
        from: "them",
        text: "Budget is confirmed at ₹12,000 + curated product hamper. Your AI screening assistant suggested Sunday 3 PM for a quick intro call!",
        time: "10:16 AM",
      },
    ],
  },
  {
    id: "m3",
    sender: "Rohan Mehta",
    handle: "@rohan.lifts",
    tag: "Inner Circle",
    unread: true,
    time: "2h ago",
    preview: "That hip-opener stretch sequence fixed my squat depth.",
    messages: [
      {
        from: "them",
        text: "That hip-opener stretch sequence fixed my squat depth. Booked a quick 15 min voice call on Friday to ask about recovery drills!",
        time: "9:30 AM",
      },
    ],
  },
  {
    id: "m4",
    sender: "Mamaearth Creator Team",
    handle: "@mamaearth · Brand Deal",
    tag: "Confirmed Call",
    unread: false,
    time: "Yesterday",
    preview: "Calendar invite confirmed for Thu, Oct 22 at 2:00 PM.",
    messages: [
      {
        from: "them",
        text: "Thanks for confirming Thursday Oct 22 at 2:00 PM! Looking forward to discussing the winter hydration line.",
        time: "Yesterday · 5:20 PM",
      },
    ],
  },
];

function MessagesView({
  profile,
  notify,
}: {
  profile: CreatorProfile;
  notify: (msg: string) => void;
}) {
  const [threads, setThreads] = useState<MessageThread[]>(INITIAL_THREADS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_THREADS[0].id);
  const [filter, setFilter] = useState<"all" | "unread" | "brands">("all");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");

  const filteredThreads = useMemo(() => {
    return threads.filter((t) => {
      if (filter === "unread" && !t.unread) return false;
      if (filter === "brands" && !t.handle.includes("Brand")) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.sender.toLowerCase().includes(q) ||
          t.preview.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [threads, filter, search]);

  const activeThread =
    threads.find((t) => t.id === selectedId) ?? filteredThreads[0] ?? threads[0];

  function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !activeThread) return;
    const text = draft.trim();
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              unread: false,
              time: "Just now",
              preview: text,
              messages: [...t.messages, { from: "me", text, time: "Just now" }],
            }
          : t
      )
    );
    setDraft("");
    notify(`Reply sent to ${activeThread.sender}`);
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">
            Messages
          </h1>
          <p className="mt-0.5 text-[14px] text-[#5f5f69]">
            Direct fan enquiries, call prep notes, and brand collaboration threads for @{profile.username}.
          </p>
        </div>
        <Link
          href="/bookings"
          className="rounded-[10px] border border-[#e2e0e6] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#18171d] hover:bg-[#fafaf8]"
        >
          View call bookings →
        </Link>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] overflow-hidden rounded-[16px] border border-[#e2e0e6] bg-white min-h-[600px]">
        {/* Left Threads Column */}
        <div className="border-b lg:border-b-0 lg:border-r border-[#e2e0e6] flex flex-col">
          <div className="p-4 border-b border-[#e2e0e6] flex flex-col gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search enquiries or brands..."
              className="h-[38px] rounded-[9px] border border-[#e2e0e6] bg-[#fafaf8] px-3 text-[13px] text-[#18171d] focus:border-[#18171d] focus:outline-none"
            />
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "unread", label: "Unread" },
                  { id: "brands", label: "Brands" },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilter(pill.id)}
                  className={`rounded-full px-3 py-1 text-[12px] font-semibold cursor-pointer ${
                    filter === pill.id
                      ? "bg-[#18171d] text-white"
                      : "bg-[#f5f6f9] text-[#5f5f69] hover:text-[#18171d]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 divide-y divide-[#f0eeeb] overflow-y-auto">
            {filteredThreads.map((t) => {
              const selected = activeThread?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(t.id);
                    setThreads((prev) =>
                      prev.map((row) => (row.id === t.id ? { ...row, unread: false } : row))
                    );
                  }}
                  className={`w-full text-left p-4 flex items-start gap-3 transition-colors cursor-pointer ${
                    selected ? "bg-[#f5f6f9]" : "hover:bg-[#fafaf8]"
                  }`}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#18171d] text-[13px] font-semibold text-white">
                    {t.sender[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-semibold text-[#18171d]">
                        {t.sender}
                      </span>
                      <span className="text-[11px] text-[#8a8a96] shrink-0">{t.time}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-[#5f5f69]">{t.preview}</p>
                    {t.tag && (
                      <span className="mt-1.5 inline-block rounded-[5px] bg-white border border-[#e2e0e6] px-2 py-0.5 text-[10px] font-semibold text-[#353241]">
                        {t.tag}
                      </span>
                    )}
                  </div>
                  {t.unread && <span className="mt-1.5 size-2 rounded-full bg-[#592eff] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Conversation Column */}
        {activeThread && (
          <div className="flex flex-col justify-between bg-[#fafaf8]/40">
            <div className="flex items-center justify-between border-b border-[#e2e0e6] bg-white px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-[#18171d] text-[14px] font-semibold text-white">
                  {activeThread.sender[0]}
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-[#18171d]">
                    {activeThread.sender}
                  </h2>
                  <p className="text-[12px] text-[#5f5f69]">{activeThread.handle}</p>
                </div>
              </div>
              <Link
                href="/bookings"
                className="rounded-[9px] border border-[#e2e0e6] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#18171d] hover:bg-[#fafaf8]"
              >
                Open in Bookings
              </Link>
            </div>

            <div className="flex-1 p-6 space-y-4 overflow-y-auto">
              {activeThread.messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.from === "me" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[75%] rounded-[14px] px-4 py-3 text-[13.5px] leading-[1.5] ${
                      m.from === "me"
                        ? "bg-[#18171d] text-white"
                        : "border border-[#e2e0e6] bg-white text-[#18171d]"
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="mt-1 text-[11px] text-[#8a8a96]">{m.time}</span>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSendReply}
              className="border-t border-[#e2e0e6] bg-white p-4 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Reply to ${activeThread.sender}...`}
                className="flex-1 h-[42px] rounded-[10px] border border-[#e2e0e6] px-3.5 text-[13px] text-[#18171d] focus:border-[#18171d] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="h-[42px] rounded-[10px] bg-[#18171d] px-5 text-[13px] font-semibold text-white hover:bg-[#2b2933] disabled:bg-[#e5e5e8] disabled:text-[#a6a6ad] cursor-pointer"
              >
                Send
              </button>
            </form>
          </div>
        )}
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. ANALYTICS (/analytics)                                                  */
/* -------------------------------------------------------------------------- */
function AnalyticsView() {
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");

  const statsByPeriod = {
    "7d": {
      views: "4,120",
      clicks: "1,480",
      conv: "52",
      aov: "₹690",
      bars: [42, 58, 51, 74, 88, 69, 95],
      labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    },
    "30d": {
      views: "14,280",
      clicks: "4,910",
      conv: "184",
      aov: "₹642",
      bars: [48, 62, 71, 66, 82, 91, 96],
      labels: ["Wk 1", "Wk 2", "Wk 3", "Wk 4", "Wk 5", "Wk 6", "Now"],
    },
    "90d": {
      views: "39,840",
      clicks: "13,200",
      conv: "498",
      aov: "₹615",
      bars: [38, 49, 57, 68, 76, 85, 98],
      labels: ["Aug", "Late Aug", "Sep", "Mid Sep", "Oct", "Mid Oct", "Now"],
    },
  }[period];

  const sources = [
    { name: "Instagram Bio Link", share: 54, visits: "7,710" },
    { name: "YouTube Descriptions", share: 23, visits: "3,284" },
    { name: "Direct & Bookmark", share: 15, visits: "2,142" },
    { name: "X / WhatsApp Shares", share: 8, visits: "1,144" },
  ];

  const topContent = [
    { title: "Sunday market haul + studio bag (Pinned)", clicks: "1,840 clicks", conv: "34 subs" },
    { title: "Book a 1:1 Video / Voice Session", clicks: "1,120 clicks", conv: "18 bookings" },
    { title: "Inner Circle Membership (₹599/mo)", clicks: "890 clicks", conv: "42 joined" },
  ];

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">Analytics</h1>
          <p className="mt-0.5 text-[14px] text-[#5f5f69]">
            Website traffic, bio link clicks, and booking &amp; membership conversions.
          </p>
        </div>

        <div className="inline-flex rounded-[10px] border border-[#e2e0e6] bg-[#f5f6f9] p-1">
          {(
            [
              { id: "7d", label: "7 days" },
              { id: "30d", label: "30 days" },
              { id: "90d", label: "90 days" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`rounded-[8px] px-3.5 py-1.5 text-[13px] font-semibold cursor-pointer ${
                period === tab.id
                  ? "bg-white text-[#18171d] shadow-xs"
                  : "text-[#5f5f69] hover:text-[#18171d]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Profile Views", value: statsByPeriod.views, note: "+18% vs prior" },
          { label: "Link Clicks", value: statsByPeriod.clicks, note: "34.3% CTR" },
          { label: "Paid Conversions", value: statsByPeriod.conv, note: "+24% growth" },
          { label: "Avg. Order Value", value: statsByPeriod.aov, note: "Calls + Subs" },
        ].map((card) => (
          <div key={card.label} className="rounded-[14px] border border-[#e2e0e6] bg-white p-4">
            <p className="text-[12px] text-[#5f5f69]">{card.label}</p>
            <p className="mt-1 text-[24px] font-bold text-[#18171d]">{card.value}</p>
            <p className="mt-2 text-[12px] font-medium text-[#1a9e58]">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">
        <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#18171d]">Visits &amp; Click Trend</h2>
            <span className="rounded-full bg-[#f1edff] px-3 py-1 text-[11px] font-semibold text-[#592eff]">
              Peak conversion window
            </span>
          </div>

          <div className="flex h-[210px] items-end gap-3 pt-4">
            {statsByPeriod.bars.map((val, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <div className="w-full max-w-[44px] rounded-t-[8px] bg-[#592eff]/15 p-1 flex items-end h-full">
                  <div
                    style={{ height: `${val}%` }}
                    className="w-full rounded-[6px] bg-[#18171d] transition-all duration-300"
                  />
                </div>
                <span className="text-[11px] font-medium text-[#5f5f69]">
                  {statsByPeriod.labels[i]}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-4">
            <h2 className="text-[15px] font-semibold text-[#18171d]">Traffic Sources</h2>
            <div className="space-y-3.5">
              {sources.map((s) => (
                <div key={s.name} className="space-y-1.5">
                  <div className="flex justify-between text-[13px]">
                    <span className="font-medium text-[#18171d]">{s.name}</span>
                    <span className="text-[#5f5f69]">
                      {s.visits} ({s.share}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#f5f6f9] overflow-hidden">
                    <div
                      style={{ width: `${s.share}%` }}
                      className="h-full rounded-full bg-[#592eff]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold text-[#18171d]">Top Converting Links</h2>
            <div className="divide-y divide-[#f0eeeb]">
              {topContent.map((c) => (
                <div key={c.title} className="py-2.5 first:pt-0 last:pb-0 flex justify-between gap-2">
                  <p className="text-[13px] font-medium text-[#18171d] truncate">{c.title}</p>
                  <span className="text-[12px] font-semibold text-[#1a9e58] shrink-0">
                    {c.conv}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. BRANDS & WORK (/brands)                                                 */
/* -------------------------------------------------------------------------- */
function BrandsView({ notify }: { notify: (msg: string) => void }) {
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "pending">("all");

  const deals = [
    {
      brand: "Zomato",
      budget: "₹12,000 + hamper",
      deliverables: "2 Instagram Reels · Weekday Bowls Campaign",
      timeline: "Oct 20 launch",
      stage: "pending",
      stageLabel: "AI Screened · Call Requested",
      aiSummary: "Budget verified by AI agent · Exclusivity window: 7 days",
    },
    {
      brand: "Mamaearth",
      budget: "₹14,500",
      deliverables: "1 Reel + 3 Stories · Winter Hydration",
      timeline: "Call Thu, Oct 22 · 2:00 PM",
      stage: "active",
      stageLabel: "Call Scheduled",
      aiSummary: "Contract terms match your creator rate card",
    },
    {
      brand: "Lenskart",
      budget: "₹18,000",
      deliverables: "1 YouTube Short + 1 Story Set",
      timeline: "Proposal sent · Awaiting sign-off",
      stage: "active",
      stageLabel: "Proposal Sent",
      aiSummary: "Includes 30-day usage rights only",
    },
  ].filter((d) => (statusFilter === "all" ? true : d.stage === statusFilter));

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">
            Brands &amp; Work
          </h1>
          <p className="mt-0.5 text-[14px] text-[#5f5f69]">
            Inbound sponsorships screened by your AI agent, deliverables, and active campaigns.
          </p>
        </div>
        <Link
          href="/bookings"
          className="rounded-[10px] bg-[#18171d] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2b2933]"
        >
          Open Brand Calls →
        </Link>
      </header>

      <div className="rounded-[16px] bg-[#18171d] p-6 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2e2d34] px-3 py-1 text-[11px] font-semibold text-[#c8c7d0]">
            AI COLLAB SCREENING
          </span>
          <h2 className="mt-2 text-[20px] font-bold">
            3 active brand partnerships · ₹44,500 pipeline
          </h2>
          <p className="mt-1 text-[13px] text-[#c8c7d0]">
            Your AI assistant filters out unpaid barter deals and confirms budgets before scheduling.
          </p>
        </div>
        <button
          type="button"
          onClick={() => notify("Copied media kit & rate card link")}
          className="rounded-[10px] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#18171d] hover:bg-[#f1f0ec] cursor-pointer"
        >
          Copy Media Kit Link
        </button>
      </div>

      <div className="flex items-center gap-2">
        {(
          [
            { id: "all", label: "All Deals (3)" },
            { id: "pending", label: "Needs Review (1)" },
            { id: "active", label: "In Progress (2)" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold cursor-pointer ${
              statusFilter === tab.id
                ? "bg-[#18171d] text-white"
                : "border border-[#e2e0e6] bg-white text-[#5f5f69] hover:text-[#18171d]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {deals.map((deal) => (
          <div
            key={deal.brand}
            className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-3.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-[#18171d] text-[14px] font-bold text-white">
                  {deal.brand[0]}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[16px] font-semibold text-[#18171d]">{deal.brand}</h3>
                    <span className="rounded-full bg-[#f5f6f9] px-2.5 py-0.5 text-[11px] font-semibold text-[#353241]">
                      {deal.stageLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#5f5f69]">{deal.deliverables}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[16px] font-bold text-[#18171d]">{deal.budget}</p>
                <p className="text-[12px] text-[#5f5f69]">{deal.timeline}</p>
              </div>
            </div>

            <div className="rounded-[10px] bg-[#f5f6f9] px-3.5 py-2 text-[12px] text-[#353241] flex items-center justify-between gap-3">
              <span>✨ {deal.aiSummary}</span>
              <button
                type="button"
                onClick={() => notify(`Sent quote & availability to ${deal.brand}`)}
                className="font-semibold text-[#592eff] hover:underline shrink-0 cursor-pointer"
              >
                Send availability →
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. DM AUTOMATION (/dm-automation)                                          */
/* -------------------------------------------------------------------------- */
function DmAutomationView({ notify }: { notify: (msg: string) => void }) {
  const [rules, setRules] = useState([
    {
      id: "r1",
      trigger: 'Comment "YOGA" on any Reel',
      replyTitle: "Sent Bio Storefront + Membership Invite",
      replyBody: "Hey! Here’s my 1:1 booking link & morning flow community you asked for ✨",
      sent: "1,420",
      ctr: "38%",
      enabled: true,
    },
    {
      id: "r2",
      trigger: 'Reply "COLLAB" to Story',
      replyTitle: "Sent Brand Enquiry & Booking Calendar",
      replyBody: "Thanks for reaching out! Share your brief or pick a 30-min discovery slot here:",
      sent: "312",
      ctr: "44%",
      enabled: true,
    },
    {
      id: "r3",
      trigger: 'Comment "STUDIO" on Posts',
      replyTitle: "Sent Equipment & Studio Tour Carousel",
      replyBody: "Here’s the full list of mics, mats, and camera gear from my studio setup:",
      sent: "408",
      ctr: "29%",
      enabled: false,
    },
  ]);

  const [selectedRuleId, setSelectedRuleId] = useState("r1");
  const selectedRule = rules.find((r) => r.id === selectedRuleId) ?? rules[0];

  function toggleRule(id: string) {
    setRules((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = !r.enabled;
        notify(`${next ? "Enabled" : "Paused"} rule: ${r.trigger}`);
        return { ...r, enabled: next };
      })
    );
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">
            DM Automation
          </h1>
          <p className="mt-0.5 text-[14px] text-[#5f5f69]">
            Turn Instagram comments and story replies into automatic bookings and subscribers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => notify("New automation draft created")}
          className="rounded-[10px] bg-[#18171d] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
        >
          + New automation
        </button>
      </header>

      <div className="rounded-[14px] border border-[#e2e0e6] bg-[#fafaf8] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold text-[#18171d]">
            2,140 automated DMs sent this month
          </p>
          <p className="text-[12px] text-[#5f5f69]">
            Generated 41 paid Inner Circle joins and 9 booked 1:1 calls
          </p>
        </div>
        <div className="w-[220px]">
          <div className="flex justify-between text-[11px] font-medium text-[#5f5f69] mb-1">
            <span>Monthly quota</span>
            <span>2,140 / 5,000</span>
          </div>
          <div className="h-2 rounded-full bg-[#e2e0e6] overflow-hidden">
            <div className="h-full w-[43%] rounded-full bg-[#1a9e58]" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="space-y-3">
          {rules.map((r) => (
            <div
              key={r.id}
              onClick={() => setSelectedRuleId(r.id)}
              className={`rounded-[16px] border p-5 transition-colors cursor-pointer ${
                selectedRuleId === r.id
                  ? "border-[#18171d] bg-white shadow-xs"
                  : "border-[#e2e0e6] bg-white hover:bg-[#fafaf8]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-full bg-[#f1edff] px-2.5 py-0.5 text-[11px] font-semibold text-[#592eff]">
                    {r.trigger}
                  </span>
                  <h3 className="mt-2 text-[15px] font-semibold text-[#18171d]">
                    {r.replyTitle}
                  </h3>
                  <p className="mt-1 text-[13px] text-[#5f5f69]">
                    {r.sent} DMs sent · {r.ctr} click-through rate
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={r.enabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleRule(r.id);
                  }}
                  className={`relative h-[22px] w-[40px] shrink-0 rounded-full transition-colors cursor-pointer ${
                    r.enabled ? "bg-[#1a9e58]" : "bg-[#d9d8de]"
                  }`}
                >
                  <span
                    className={`block size-[18px] rounded-full bg-white shadow transition-transform ${
                      r.enabled ? "translate-x-[20px]" : "translate-x-[2px]"
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col gap-3">
          <span className="text-[11px] font-semibold tracking-[0.5px] text-[#8a8a96]">
            LIVE DM PREVIEW
          </span>
          <div className="rounded-[14px] bg-[#f5f6f9] p-4 flex flex-col gap-3">
            <div className="self-start rounded-[12px] bg-white border border-[#e2e0e6] px-3 py-2 text-[12px] text-[#5f5f69]">
              {selectedRule.trigger}
            </div>
            <div className="self-end max-w-[90%] rounded-[14px] bg-[#18171d] p-3.5 text-white flex flex-col gap-2">
              <p className="text-[12.5px] leading-[1.45]">{selectedRule.replyBody}</p>
              <span className="rounded-[8px] bg-white px-3 py-1.5 text-center text-[11px] font-semibold text-[#18171d]">
                Open Link ↗
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. SCHEDULING POSTS (/scheduling)                                          */
/* -------------------------------------------------------------------------- */
function SchedulingView({
  notify,
}: {
  title: string;
  description: string;
  notify: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "scheduled" | "published">("all");
  const items = [
    {
      id: "s1",
      title: "Sunday Slow Mobility Flow (30 min full video)",
      when: "Sun, Oct 11 · 9:00 AM",
      audience: "Members Only",
      type: "Video",
      status: "scheduled",
    },
    {
      id: "s2",
      title: "Studio Lighting & Camera Angles Carousel",
      when: "Tue, Oct 13 · 6:30 PM",
      audience: "Public",
      type: "Carousel · 6 photos",
      status: "scheduled",
    },
    {
      id: "s3",
      title: "Q&A Prompt: Pick Friday’s Workshop Topic",
      when: "Thu, Oct 15 · 12:00 PM",
      audience: "Inner Circle",
      type: "Poll",
      status: "scheduled",
    },
    {
      id: "s4",
      title: "Sunday market haul + what’s in my studio bag",
      when: "Published 1h ago",
      audience: "Public · Pinned",
      type: "Carousel · 7 photos",
      status: "published",
    },
  ].filter((x) => (filter === "all" ? true : x.status === filter));

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">
            Scheduling Posts
          </h1>
          <p className="mt-0.5 text-[14px] text-[#5f5f69]">
            Queue exclusive drops, subscriber polls, and public posts onto your creator website.
          </p>
        </div>
        <button
          type="button"
          onClick={() => notify("New post added to scheduled queue")}
          className="rounded-[10px] bg-[#18171d] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2b2933] cursor-pointer"
        >
          + Schedule new post
        </button>
      </header>

      <div className="flex items-center gap-2">
        {(
          [
            { id: "all", label: "All Posts (4)" },
            { id: "scheduled", label: "Scheduled (3)" },
            { id: "published", label: "Published (1)" },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold cursor-pointer ${
              filter === pill.id
                ? "bg-[#18171d] text-white"
                : "border border-[#e2e0e6] bg-white text-[#5f5f69] hover:text-[#18171d]"
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      <div className="rounded-[16px] border border-[#e2e0e6] bg-white divide-y divide-[#e2e0e6]">
        {items.map((post) => (
          <div
            key={post.id}
            className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[15px] font-semibold text-[#18171d]">{post.title}</p>
                <span className="rounded-[6px] bg-[#f5f6f9] px-2 py-0.5 text-[11px] font-semibold text-[#353241]">
                  {post.audience}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-[#5f5f69]">
                {post.when} · {post.type}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  post.status === "published"
                    ? "bg-[#eaf7ef] text-[#1a9e58]"
                    : "bg-[#fff4e5] text-[#b06810]"
                }`}
              >
                {post.status === "published" ? "Live on site" : "Scheduled"}
              </span>
              {post.status === "scheduled" && (
                <button
                  type="button"
                  onClick={() => notify(`Published "${post.title}" now`)}
                  className="rounded-[9px] border border-[#e2e0e6] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
                >
                  Publish now
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. WALLET & EARNINGS (/wallet)                                             */
/* -------------------------------------------------------------------------- */
function WalletView({ notify }: { notify: (msg: string) => void }) {
  const [withdrawn, setWithdrawn] = useState(false);

  const transactions = [
    {
      source: "Inner Circle & Community Subscriptions (Oct batch)",
      date: "Today · 10:15 AM",
      status: "Settled",
      tone: "bg-[#eaf7ef] text-[#1a9e58]",
      amount: "+₹18,400",
    },
    {
      source: "1:1 Video Call · Kabir Singh (30 min)",
      date: "Today · 9:30 AM",
      status: "Held in Escrow",
      tone: "bg-[#fff4e5] text-[#b06810]",
      amount: "+₹1,500",
    },
    {
      source: "1:1 Voice Call · Ananya Rao (15 min)",
      date: "Yesterday · 6:00 PM",
      status: "Settled",
      tone: "bg-[#eaf7ef] text-[#1a9e58]",
      amount: "+₹800",
    },
    {
      source: "Brand Sponsorship Payout · Minimalist",
      date: "Oct 3 · 4:10 PM",
      status: "Paid Out",
      tone: "bg-[#f5f6f9] text-[#353241]",
      amount: "−₹15,000",
    },
  ];

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">
            Wallet &amp; Earnings
          </h1>
          <p className="mt-0.5 text-[14px] text-[#5f5f69]">
            Track settled creator revenue, 1:1 call escrows, and instant bank payouts.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-[16px] bg-[#18171d] p-6 text-white flex flex-col justify-between gap-4">
          <div>
            <p className="text-[12px] text-[#c8c7d0]">Available to withdraw</p>
            <p className="mt-1 text-[30px] font-bold">
              {withdrawn ? "₹0" : "₹34,850"}
            </p>
          </div>
          <button
            type="button"
            disabled={withdrawn}
            onClick={() => {
              setWithdrawn(true);
              notify("Payout of ₹34,850 initiated to HDFC •••• 4821");
            }}
            className="h-[42px] rounded-[10px] bg-white px-4 text-[13px] font-semibold text-[#18171d] hover:bg-[#f1f0ec] disabled:opacity-50 cursor-pointer"
          >
            {withdrawn ? "Payout initiated ✓" : "Withdraw to bank"}
          </button>
        </div>

        <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-6 flex flex-col justify-between">
          <div>
            <p className="text-[12px] text-[#5f5f69]">Held safely in call escrow</p>
            <p className="mt-1 text-[28px] font-bold text-[#18171d]">₹3,800</p>
          </div>
          <p className="text-[12px] text-[#5f5f69]">
            Auto-released 2 hours after each confirmed 1:1 call completes.
          </p>
        </div>

        <div className="rounded-[16px] border border-[#e2e0e6] bg-white p-6 flex flex-col justify-between">
          <div>
            <p className="text-[12px] text-[#5f5f69]">Payout bank account</p>
            <p className="mt-1 text-[18px] font-bold text-[#18171d]">HDFC Bank · •••• 4821</p>
          </div>
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#1a9e58]">✓ Verified instant UPI/IMPS</span>
            <span className="text-[#5f5f69]">Lifetime: ₹1,42,600</span>
          </div>
        </div>
      </div>

      <div className="rounded-[16px] border border-[#e2e0e6] bg-white overflow-hidden">
        <div className="border-b border-[#e2e0e6] px-5 py-3.5">
          <h2 className="text-[15px] font-semibold text-[#18171d]">Recent Transactions</h2>
        </div>
        <div className="divide-y divide-[#f0eeeb]">
          {transactions.map((tx) => (
            <div key={tx.source} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-[14px] font-semibold text-[#18171d]">{tx.source}</p>
                <p className="text-[12px] text-[#5f5f69]">{tx.date}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tx.tone}`}>
                  {tx.status}
                </span>
                <span className="text-[14px] font-bold text-[#18171d] min-w-[78px] text-right">
                  {tx.amount}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. LEARN & EARN (/learn)                                                   */
/* -------------------------------------------------------------------------- */
function LearnView({
  profile,
  notify,
}: {
  profile: CreatorProfile;
  notify: (msg: string) => void;
}) {
  const [completedIds, setCompletedIds] = useState<string[]>(["g1"]);

  const guides = [
    {
      id: "g1",
      tag: "PRICING PLAYBOOK",
      title: "How to price 15-min voice vs 30-min video 1:1 calls",
      summary: "Anchor your 30-min video rate so voice Q&As feel like an easy impulse booking.",
      duration: "4 min read",
    },
    {
      id: "g2",
      tag: "BRAND DEALS",
      title: "Turning DM collab enquiries into paid ₹15k+ retainers",
      summary: "Use AI call screening to filter barter requests and confirm budgets automatically.",
      duration: "6 min read",
    },
    {
      id: "g3",
      tag: "MEMBERSHIPS",
      title: "Converting bio-link visitors into Inner Circle subscribers",
      summary: "Pin one high-context carousel post and run weekly polls so members stay active.",
      duration: "5 min read",
    },
    {
      id: "g4",
      tag: "AUTOMATION",
      title: "Setting keyword triggers that book calls while you sleep",
      summary: "Pair Instagram comment triggers with your direct Creators.app booking link.",
      duration: "3 min read",
    },
  ];

  function toggleComplete(id: string, title: string) {
    setCompletedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      notify(prev.includes(id) ? `Marked unread: ${title}` : `Completed: ${title}`);
      return next;
    });
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#18171d]">
            Learn &amp; Earn
          </h1>
          <p className="mt-0.5 text-[14px] text-[#5f5f69]">
            Playbooks tailored for @{profile.username} to grow 1:1 calls, memberships, and brand deals.
          </p>
        </div>
        <span className="rounded-full bg-[#eaf7ef] px-3.5 py-1.5 text-[12px] font-semibold text-[#1a9e58]">
          {completedIds.length} of {guides.length} guides completed
        </span>
      </header>

      <div className="rounded-[20px] bg-[#18171d] p-7 text-white flex flex-wrap items-center justify-between gap-6">
        <div className="max-w-[560px]">
          <span className="inline-block rounded-full bg-[#2e2d34] px-3 py-1 text-[11px] font-semibold text-[#c8c7d0]">
            FEATURED COURSE · CREATOR GROWTH
          </span>
          <h2 className="mt-3 text-[26px] font-bold leading-[1.2]">
            From bio link clicks to predictable ₹50k/month recurring income
          </h2>
          <p className="mt-2 text-[14px] text-[#c8c7d0]">
            Step-by-step templates for pinned posts, DM triggers, and weekend 1:1 availability slots.
          </p>
        </div>
        <Link
          href="/bookings/availability"
          className="rounded-[12px] bg-white px-5 py-3 text-[14px] font-semibold text-[#18171d] hover:bg-[#f1f0ec]"
        >
          Apply to my schedule →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {guides.map((g) => {
          const done = completedIds.includes(g.id);
          return (
            <div
              key={g.id}
              className="rounded-[16px] border border-[#e2e0e6] bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#f5f6f9] px-2.5 py-0.5 text-[10px] font-semibold text-[#592eff]">
                    {g.tag}
                  </span>
                  <span className="text-[12px] text-[#8a8a96]">{g.duration}</span>
                </div>
                <h3 className="mt-2.5 text-[16px] font-semibold text-[#18171d]">{g.title}</h3>
                <p className="mt-1 text-[13px] leading-[1.5] text-[#5f5f69]">{g.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => toggleComplete(g.id, g.title)}
                className={`h-[38px] rounded-[10px] border text-[13px] font-semibold cursor-pointer transition-colors ${
                  done
                    ? "border-[#1a9e58] bg-[#eaf7ef] text-[#1a9e58]"
                    : "border-[#e2e0e6] bg-white text-[#18171d] hover:bg-[#fafaf8]"
                }`}
              >
                {done ? "✓ Completed" : "Mark as completed"}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
