"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type {
  AvailabilitySettings,
  CallBooking,
  CreatorProfile,
  DateOverride,
} from "@/lib/types";
import type { BookingsWorkspaceBundle } from "@/lib/workspace";

type NavGuardFn = (href: string) => boolean;

const DashboardGuardContext = createContext<{
  registerGuard: (fn: NavGuardFn | null) => void;
} | null>(null);

interface WorkspaceContextValue {
  profile: CreatorProfile;
  setProfile: React.Dispatch<React.SetStateAction<CreatorProfile>>;
  bookings: CallBooking[];
  setBookings: React.Dispatch<React.SetStateAction<CallBooking[]>>;
  availability: AvailabilitySettings;
  setAvailability: React.Dispatch<React.SetStateAction<AvailabilitySettings>>;
  overrides: DateOverride[];
  setOverrides: React.Dispatch<React.SetStateAction<DateOverride[]>>;
  isDemoMode: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside DashboardShell");
  }
  return ctx;
}

export function useDashboardNavGuard(guardFn: NavGuardFn) {
  const ctx = useContext(DashboardGuardContext);
  const guardRef = useRef(guardFn);

  useEffect(() => {
    guardRef.current = guardFn;
  }, [guardFn]);

  useEffect(() => {
    if (!ctx) return;
    ctx.registerGuard((href: string) => guardRef.current(href));
    return () => ctx.registerGuard(null);
  }, [ctx]);
}

interface DashboardShellProps {
  initialWorkspace: BookingsWorkspaceBundle;
  onGuardNavigate?: (href: string) => boolean;
  children: React.ReactNode;
}

export function DashboardShell({
  initialWorkspace,
  onGuardNavigate,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<CreatorProfile>(initialWorkspace.profile);
  const [bookings, setBookings] = useState<CallBooking[]>(initialWorkspace.bookings);
  const [availability, setAvailability] = useState<AvailabilitySettings>(
    initialWorkspace.availability
  );
  const [overrides, setOverrides] = useState<DateOverride[]>(initialWorkspace.overrides);
  const isDemoMode = initialWorkspace.isDemoMode;

  const [reminderState, setReminderState] = useState<"hidden" | "upcoming" | "live">("hidden");
  const [globalLobbyOpen, setGlobalLobbyOpen] = useState(false);
  const registeredGuardRef = useRef<NavGuardFn | null>(null);

  const registerGuard = useCallback((fn: NavGuardFn | null) => {
    registeredGuardRef.current = fn;
  }, []);

  const initials =
    `${profile.first_name?.[0] || "A"}${profile.last_name?.[0] || "V"}`.toUpperCase();
  const siteInitials =
    `${profile.first_name?.[0] || "A"}${profile.last_name?.[0] || "K"}`.toUpperCase();

  const overviewItems = [
    { label: "Home", href: "/dashboard", icon: "/assets/a94aa71e8a96c75e.svg" },
    { label: "Bookings", href: "/bookings", icon: "/assets/75d9d9b96fc74b18.svg" },
    { label: "Messages", href: "/messages", icon: "/assets/932b60a5cbef27b5.svg" },
    { label: "Analytics", href: "/analytics", icon: "/assets/244380f3d6da475a.svg" },
  ];

  const mainItems = [
    { label: "Brands & Work", href: "/brands", icon: "/assets/ab46351387f3efb8.svg", badge: "3" },
    { label: "DM Automation", href: "/dm-automation", icon: "/assets/219418ef42da516c.svg" },
    { label: "Scheduling Posts", href: "/scheduling", icon: "/assets/4a61abf872110228.svg" },
  ];

  const moreItems = [
    { label: "Wallet & Earnings", href: "/wallet", icon: "/assets/578494bcb125dbc1.svg" },
    { label: "Learn & Earn", href: "/learn", icon: "/assets/aa3df075330c6ae7.svg" },
  ];

  function handleNav(e: React.MouseEvent, href: string) {
    const activeGuard = onGuardNavigate ?? registeredGuardRef.current;
    if (activeGuard && !activeGuard(href)) {
      e.preventDefault();
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/auth");
  }

  return (
    <WorkspaceContext.Provider
      value={{
        profile,
        setProfile,
        bookings,
        setBookings,
        availability,
        setAvailability,
        overrides,
        setOverrides,
        isDemoMode,
      }}
    >
      <DashboardGuardContext.Provider value={{ registerGuard }}>
        <div className="flex min-h-screen bg-white text-[#18171d]">
      {/* Fixed/Sticky Sidebar (266px exact from Figma 3:3834) */}
      <aside className="sticky top-0 flex h-screen w-[266px] shrink-0 flex-col border-r border-[#c0bebc] bg-[#f5f6f9] select-none">
        {/* Brand Header with Creators.app rounded-square logo mark */}
        <div className="px-5 pt-6 pb-5">
          <Link href="/" className="flex items-center gap-2.5 w-fit">
            <span className="flex size-[24px] items-center justify-center rounded-[6px] bg-[#18171d] text-[12px] font-bold text-white shadow-xs">
              C
            </span>
            <span className="text-[18px] font-bold tracking-[-0.02em] text-[#18171d]">
              Creators.app
            </span>
          </Link>
        </div>

        {/* YOUR WEBSITE pill matching Figma 3:3868 */}
        <div className="px-4 pb-5">
          <p className="px-1.5 pb-2 text-[11px] font-semibold tracking-[0.6px] text-[#8a8a96]">
            YOUR WEBSITE
          </p>
          <Link
            href={`/${profile.username}`}
            className="flex items-center justify-between gap-2 rounded-[12px] border border-[#e2e0e6] bg-white px-3 py-2.5 text-[13px] font-medium text-[#18171d] hover:border-[#18171d]/30 transition-colors"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-[#18171d] text-[11px] font-semibold text-white">
                {siteInitials}
              </span>
              <span className="truncate">creators.app/{profile.username}</span>
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/bd0f451490da5a13.svg" alt="" className="size-3 shrink-0" />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 space-y-5">
          <div>
            <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-[0.6px] text-[#8a8a96]">
              OVERVIEW
            </p>
            <div className="space-y-0.5">
              {overviewItems.map((item) => {
                const active =
                  item.href === "/bookings"
                    ? pathname.startsWith("/bookings")
                    : pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleNav(e, item.href)}
                    className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] font-medium transition-colors ${active
                        ? "bg-white text-[#18171d] shadow-[0_1px_2px_rgba(0,0,0,0.04)] font-semibold border border-[#e2e0e6]/70"
                        : "text-[#5f5f69] hover:bg-white/60 hover:text-[#18171d]"
                      }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.icon} alt="" className="size-[18px] shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-[0.6px] text-[#8a8a96]">
              MAIN
            </p>
            <div className="space-y-0.5">
              {mainItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleNav(e, item.href)}
                    className={`flex items-center justify-between rounded-[10px] px-3 py-2.5 text-[14px] font-medium transition-colors ${active
                        ? "bg-white text-[#18171d] shadow-[0_1px_2px_rgba(0,0,0,0.04)] font-semibold border border-[#e2e0e6]/70"
                        : "text-[#5f5f69] hover:bg-white/60 hover:text-[#18171d]"
                      }`}
                  >
                    <span className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.icon} alt="" className="size-[18px] shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[#e5484d] px-1.5 text-[11px] font-semibold text-white">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-[0.6px] text-[#8a8a96]">
              MORE
            </p>
            <div className="space-y-0.5">
              {moreItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleNav(e, item.href)}
                    className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] font-medium transition-colors ${active
                        ? "bg-white text-[#18171d] shadow-[0_1px_2px_rgba(0,0,0,0.04)] font-semibold border border-[#e2e0e6]/70"
                        : "text-[#5f5f69] hover:bg-white/60 hover:text-[#18171d]"
                      }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.icon} alt="" className="size-[18px] shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Call Alert Preview Triggers (C51 Upcoming & C51b Ongoing Live Call) + Account Block */}
        <div className="border-t border-[#e2e0e6] p-4 flex flex-col gap-2.5">
          <div className="rounded-[10px] border border-[#e2e0e6] bg-white p-2 flex flex-col gap-1.5">
            <span className="px-1 text-[10px] font-semibold tracking-[0.5px] text-[#8a8a96]">
              CALL NOTIFICATIONS
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setReminderState((cur) => (cur === "upcoming" ? "hidden" : "upcoming"))
                }
                className={`rounded-[7px] px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${reminderState === "upcoming"
                    ? "bg-[#18171d] text-white"
                    : "bg-[#fff4e5] text-[#b06810] hover:bg-[#ffe8cc]"
                  }`}
              >
                Upcoming (10m)
              </button>
              <button
                type="button"
                onClick={() =>
                  setReminderState((cur) => (cur === "live" ? "hidden" : "live"))
                }
                className={`rounded-[7px] px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${reminderState === "live"
                    ? "bg-[#d94848] text-white"
                    : "bg-[#fce9e9] text-[#d94848] hover:bg-[#f9d6d6]"
                  }`}
              >
                Ongoing Live
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-[10px] bg-white px-3 py-2.5 border border-[#e2e0e6]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#18171d] text-[12px] font-semibold text-white">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#18171d]">
                  {profile.first_name} {profile.last_name}
                </p>
                <p className="truncate text-[11px] text-[#5f5f69]">
                  {isDemoMode ? "Demo workspace" : `@${profile.username}`}
                </p>
              </div>
            </div>
            {isDemoMode ? (
              <Link
                href="/auth"
                className="text-[11px] font-semibold text-[#592eff] hover:underline shrink-0"
              >
                Sign in
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleSignOut}
                className="text-[11px] font-medium text-[#5f5f69] hover:text-[#18171d] shrink-0 cursor-pointer"
              >
                Log out
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 bg-white relative">
        {isDemoMode && (
          <div className="flex items-center justify-between border-b border-[#e2e0e6] bg-[#fafaf8] px-8 py-2 text-[12px] text-[#5f5f69]">
            <span>
              Viewing <strong className="text-[#18171d]">creators.app/{profile.username}</strong> showcase workspace.
            </span>
            <Link href="/auth" className="font-semibold text-[#592eff] hover:underline">
              Sign in / Create your account →
            </Link>
          </div>
        )}

        {children}

        {/* C51 / C51b Exact Figma Floating Top-Right Notification Card */}
        {reminderState !== "hidden" && (
          <div className="fixed top-6 right-6 z-50 w-[360px] rounded-[16px] border border-[#e2e0e6] bg-white p-[17px] text-[#18171d] shadow-[0_12px_36px_rgba(0,0,0,0.16)] flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="flex size-[40px] shrink-0 items-center justify-center rounded-full bg-[#18171d] text-[15px] font-semibold text-white">
                K
              </div>
              <div className="flex-1 min-w-0">
                {reminderState === "upcoming" ? (
                  <p className="text-[10px] font-semibold tracking-[0.5px] text-[#b06810]">
                    STARTS IN 10 MIN
                  </p>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-[#d94848] animate-pulse" />
                    <span className="text-[10px] font-semibold tracking-[0.5px] text-[#d94848]">
                      LIVE NOW
                    </span>
                  </div>
                )}
                <p className="mt-0.5 text-[15px] font-semibold leading-[20px] text-[#18171d]">
                  {reminderState === "upcoming"
                    ? "Your call with Kabir is coming up"
                    : "Kabir is waiting — your call has started"}
                </p>
                <p className="mt-0.5 text-[12px] text-[#5f5f69]">
                  Kabir Singh · Video · 30 min
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReminderState("hidden")}
                className="text-[14px] text-[#8a8a96] hover:text-[#18171d] cursor-pointer"
                aria-label="Close notification"
              >
                ✕
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReminderState("hidden")}
                className="flex-1 h-[35px] rounded-[9px] border border-[#e2e0e6] bg-white px-3 text-[12px] font-semibold text-[#18171d] hover:bg-[#fafaf8] cursor-pointer"
              >
                {reminderState === "live" ? "Dismiss" : "Remind me in 5 min"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setReminderState("hidden");
                  setGlobalLobbyOpen(true);
                }}
                className={`flex flex-1 h-[35px] items-center justify-center gap-1.5 rounded-[9px] px-3 text-[12px] font-semibold text-white cursor-pointer ${reminderState === "live"
                    ? "bg-[#ef4444] hover:opacity-90"
                    : "bg-[#18171d] hover:bg-[#2b2933]"
                  }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/f160e6e1fc08a2ed.svg" alt="" className="size-3.5 invert" />
                <span>{reminderState === "live" ? "Join now" : "Open lobby"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Global Call Lobby Modal (opens from C51/C51b from ANY page) */}
        {globalLobbyOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18171d]/60 p-4">
            <div className="w-full max-w-[460px] rounded-[20px] bg-[#18171d] p-7 text-white shadow-2xl flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#2e2d34] px-3 py-1 text-[12px] font-medium text-[#c8c7d0]">
                  1:1 Video Call Room
                </span>
                <button
                  type="button"
                  onClick={() => setGlobalLobbyOpen(false)}
                  className="text-[#8a8a96] hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div>
                <h3 className="text-[20px] font-semibold">Kabir Singh</h3>
                <p className="text-[13px] text-[#c8c7d0]">
                  Today · 4:00 – 4:30 PM · Video · 30 min
                </p>
              </div>
              <div className="h-[180px] rounded-[14px] bg-[#2e2d34] flex flex-col items-center justify-center gap-2 text-[#c8c7d0]">
                <div className="flex size-12 items-center justify-center rounded-full bg-white/10 text-[18px] font-semibold text-white">
                  {initials}
                </div>
                <p className="text-[13px]">Camera &amp; microphone ready</p>
              </div>
              <button
                type="button"
                onClick={() => setGlobalLobbyOpen(false)}
                className="h-[46px] rounded-[10px] bg-[#1a9e58] text-[14px] font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                Join Video Room
              </button>
            </div>
          </div>
        )}
      </div>
      </div>
      </DashboardGuardContext.Provider>
    </WorkspaceContext.Provider>
  );
}
