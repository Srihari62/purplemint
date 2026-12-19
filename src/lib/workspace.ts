import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_WEEKLY_HOURS } from "./theme";
import type {
  AvailabilitySettings,
  CallBooking,
  CreatorHighlight,
  CreatorPost,
  CreatorProfile,
  DateOverride,
  SubscriptionPlan,
} from "./types";

export const DEMO_AANYA_ID = "11111111-1111-4111-8111-111111111111";

export async function sha256Hex(input: string): Promise<string> {
  const normalized = input.trim().toLowerCase();
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function seedStarterContentForCreator(
  supabase: SupabaseClient,
  creatorId: string
) {
  const { count: postCount } = await supabase
    .from("creator_posts")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", creatorId);

  if (!postCount || postCount === 0) {
    await supabase.from("creator_highlights").insert([
      { creator_id: creatorId, label: "Yoga", image_url: "/assets/057dd0b102ca9035.png", sort_order: 1 },
      { creator_id: creatorId, label: "Recipes", image_url: "/assets/e15c0e812c20ef7c.png", sort_order: 2 },
      { creator_id: creatorId, label: "Studio", image_url: "/assets/977f60cabf32b6b2.png", sort_order: 3 },
      { creator_id: creatorId, label: "Q&A", image_url: "/assets/0fe9eb7a14a09cbb.png", sort_order: 4 },
      { creator_id: creatorId, label: "Travel", image_url: "/assets/c3c26e70da48ecd9.png", sort_order: 5 },
      { creator_id: creatorId, label: "Tips", image_url: "/assets/057dd0b102ca9035.png", sort_order: 6 },
    ]);

    await supabase.from("creator_posts").insert([
      {
        creator_id: creatorId,
        post_type: "carousel",
        visibility: "public",
        is_pinned: true,
        is_new: false,
        caption: "Sunday market haul + what’s in my studio bag this week",
        media_urls: [
          "/assets/977f60cabf32b6b2.png",
          "/assets/e15c0e812c20ef7c.png",
          "/assets/c3c26e70da48ecd9.png",
          "/assets/057dd0b102ca9035.png",
          "/assets/0fe9eb7a14a09cbb.png",
          "/assets/5ccaa3ddcf870702.png",
          "/assets/977f60cabf32b6b2.png",
        ],
        time_label: "1h ago",
        sort_order: 1,
      },
      {
        creator_id: creatorId,
        post_type: "text",
        visibility: "public",
        is_pinned: false,
        is_new: false,
        caption: "Three things I wish someone told me before my first year of teaching yoga: your body will not look like your students’ bodies, rest is a practice not a reward, and the best classes leave room for silence.",
        body_text: "Three things I wish someone told me before my first year of teaching yoga: your body will not look like your students’ bodies, rest is a practice not a reward, and the best classes leave room for silence.",
        media_urls: [],
        time_label: "2h ago",
        sort_order: 2,
      },
      {
        creator_id: creatorId,
        post_type: "photo",
        visibility: "public",
        is_pinned: false,
        is_new: false,
        caption: "Studio shoot",
        media_urls: [
          "/assets/c3c26e70da48ecd9.png",
          "/assets/e15c0e812c20ef7c.png",
          "/assets/977f60cabf32b6b2.png",
        ],
        time_label: "5h ago",
        sort_order: 3,
      },
      {
        creator_id: creatorId,
        post_type: "video_portrait",
        visibility: "public",
        is_pinned: false,
        is_new: false,
        caption: "Quick tip: reset your breath before a hard set",
        media_urls: ["/assets/c3c26e70da48ecd9.png"],
        duration_label: "0:48",
        time_label: "18h ago",
        sort_order: 4,
      },
      {
        creator_id: creatorId,
        post_type: "poll",
        visibility: "members",
        is_pinned: false,
        is_new: true,
        caption: "Planning next Sunday’s live community session — which flow should we focus on together?",
        media_urls: [],
        poll_options: [
          { id: "opt1", label: "Morning mobility & breathwork (30 min)", votes: 148 },
          { id: "opt2", label: "Deep stretch & sleep meditation", votes: 94 },
          { id: "opt3", label: "Desk-posture reset & Q&A", votes: 62 },
        ],
        time_label: "3 days ago",
        sort_order: 5,
      },
    ]);

    await supabase.from("subscription_plans").insert([
      {
        creator_id: creatorId,
        name: "Community",
        price_inr: 199,
        description: "Community posts & Lives",
        sort_order: 1,
      },
      {
        creator_id: creatorId,
        name: "Inner Circle",
        price_inr: 599,
        description: "Everything + 1:1 access",
        sort_order: 2,
      },
    ]);
  }

  const { count: availCount } = await supabase
    .from("availability_settings")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", creatorId);

  if (!availCount || availCount === 0) {
    await supabase.from("availability_settings").insert({
      creator_id: creatorId,
      timezone: "Asia/Kolkata (IST)",
      weekly_hours: DEFAULT_WEEKLY_HOURS,
      break_minutes: 15,
      notice_hours: 24,
      book_ahead_days: 30,
      video_30_price_inr: 1500,
      voice_15_price_inr: 800,
      brand_30_price_inr: 5000,
    });

    await supabase.from("date_overrides").insert({
      creator_id: creatorId,
      date_range_label: "Oct 15–18",
      month_label: "OCT",
      day_range_label: "15–18",
      start_date: "2026-10-15",
      end_date: "2026-10-18",
      note: "Travelling",
      is_unavailable: true,
    });
  }

  const { count: bookingCount } = await supabase
    .from("call_bookings")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", creatorId);

  if (!bookingCount || bookingCount === 0) {
    await supabase.from("call_bookings").insert([
      {
        creator_id: creatorId,
        audience: "fan",
        requester_name: "Priya Sharma",
        requester_handle: "@priya.wellness · First-time booking",
        requester_avatar_url: "/assets/c4369bb3ffe14037.png",
        requester_badge: "VIP",
        call_type: "video",
        duration_min: 30,
        price_inr: 1500,
        scheduled_date: "2026-10-08",
        scheduled_label: "Thu, Oct 8 · 4:00 – 4:30 PM",
        time_range: "4:00 – 4:30 PM",
        status: "pending",
        respond_deadline_label: "Respond in 22h",
        slot_conflict_note: "1 other request for this time · the first one you accept gets the slot",
        message: "Hey! I’m transitioning from a desk job into teaching yoga part-time and would love your advice on structuring beginner sequences.",
        is_next_call: false,
        join_state: "locked",
      },
      {
        creator_id: creatorId,
        audience: "fan",
        requester_name: "Rohan Mehta",
        requester_handle: "@rohan.lifts · Booked 2 calls before",
        requester_avatar_url: "/assets/6fa781b30032efd7.png",
        requester_badge: "Pro",
        call_type: "voice",
        duration_min: 15,
        price_inr: 800,
        scheduled_date: "2026-10-09",
        scheduled_label: "Fri, Oct 9 · 11:00 – 11:15 AM",
        time_range: "11:00 – 11:15 AM",
        status: "pending",
        respond_deadline_label: "Respond in 40h",
        message: "Quick check-in on mobility stretches before half-marathon training ramps up next week!",
        is_next_call: false,
        join_state: "locked",
      },
      {
        creator_id: creatorId,
        audience: "fan",
        requester_name: "Kabir Singh",
        requester_handle: "@kabir.s",
        requester_avatar_url: "/assets/037c74e6c3621c8e.png",
        call_type: "video",
        duration_min: 30,
        price_inr: 1500,
        scheduled_date: "2026-10-05",
        scheduled_label: "Today · 4:00 PM",
        time_range: "4:00 – 4:30 PM",
        status: "upcoming",
        message: "Looking forward to discussing daily breathwork routines and posture fixes.",
        is_next_call: true,
        join_state: "locked",
        join_countdown_label: "Starts in 2h 15m",
      },
      {
        creator_id: creatorId,
        audience: "fan",
        requester_name: "Ananya Rao",
        requester_handle: "@ananya.rao",
        requester_avatar_url: "/assets/5a6a1a6e3298555d.png",
        requester_badge: "Sub",
        call_type: "voice",
        duration_min: 15,
        price_inr: 800,
        scheduled_date: "2026-10-07",
        scheduled_label: "Wed, Oct 7 · 6:00 – 6:15 PM",
        time_range: "6:00 – 6:15 PM",
        status: "upcoming",
        message: "Questions on morning nutrition and nervous system recovery.",
        is_next_call: false,
        join_state: "locked",
      },
      {
        creator_id: creatorId,
        audience: "fan",
        requester_name: "Meera Iyer",
        requester_handle: "@meera.iyer",
        requester_avatar_url: "/assets/77e811bf74a2643e.png",
        call_type: "video",
        duration_min: 30,
        price_inr: 1500,
        scheduled_date: "2026-10-10",
        scheduled_label: "Sat, Oct 10 · 12:00 – 12:30 PM",
        time_range: "12:00 – 12:30 PM",
        status: "upcoming",
        message: "Planning my 30-day flexibility challenge and wanted 1:1 guidance.",
        is_next_call: false,
        join_state: "locked",
      },
      {
        creator_id: creatorId,
        audience: "brand",
        requester_name: "Zomato",
        requester_handle: "@zomato · Brand Partner",
        requester_avatar_url: "/assets/c4369bb3ffe14037.png",
        requester_badge: "Enterprise",
        call_type: "video",
        duration_min: 30,
        price_inr: 12000,
        scheduled_date: "2026-10-11",
        scheduled_label: "Sun, Oct 11 · 3:00 – 3:30 PM",
        time_range: "3:00 – 3:30 PM",
        status: "pending",
        respond_deadline_label: "Respond in 18h",
        message: "Looking to partner on a 2-reel campaign showcasing healthy weekday bowls for working professionals.",
        ai_summary: "Budget confirmed: ₹12,000 + product hamper · 2 Instagram Reels · Oct 20 launch window",
        is_next_call: false,
        join_state: "locked",
      },
      {
        creator_id: creatorId,
        audience: "fan",
        requester_name: "Ananya Rao",
        requester_handle: "@ananya.rao",
        requester_avatar_url: "/assets/5a6a1a6e3298555d.png",
        requester_badge: "Sub",
        call_type: "voice",
        duration_min: 15,
        price_inr: 800,
        scheduled_date: "2026-10-21",
        scheduled_label: "Wed, Oct 21 · 6:00 PM",
        time_range: "6:00 – 6:15 PM",
        status: "upcoming",
        message: "Follow-up check-in on daily breathing practice.",
        is_next_call: false,
        join_state: "locked",
      },
      {
        creator_id: creatorId,
        audience: "brand",
        requester_name: "Mamaearth",
        requester_handle: "@mamaearth · Brand Partner",
        requester_avatar_url: "/assets/6fa781b30032efd7.png",
        requester_badge: "Enterprise",
        call_type: "video",
        duration_min: 30,
        price_inr: 5000,
        scheduled_date: "2026-10-22",
        scheduled_label: "Thu, Oct 22 · 2:00 PM",
        time_range: "2:00 – 2:30 PM",
        status: "upcoming",
        message: "Q4 wellness skincare collaboration briefing call.",
        is_next_call: false,
        join_state: "locked",
      },
    ]);
  }
}

export interface CreatorWebsiteBundle {
  profile: CreatorProfile;
  highlights: CreatorHighlight[];
  posts: CreatorPost[];
  plans: SubscriptionPlan[];
}

export async function fetchCreatorWebsiteByUsername(
  supabase: SupabaseClient,
  username: string
): Promise<CreatorWebsiteBundle | null> {
  const { data: profile } = await supabase
    .from("creator_profiles")
    .select("*")
    .ilike("username", username)
    .maybeSingle();

  if (!profile) return null;

  const [{ data: highlights }, { data: posts }, { data: plans }] = await Promise.all([
    supabase
      .from("creator_highlights")
      .select("*")
      .eq("creator_id", profile.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("creator_posts")
      .select("*")
      .eq("creator_id", profile.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("subscription_plans")
      .select("*")
      .eq("creator_id", profile.id)
      .order("sort_order", { ascending: true }),
  ]);

  return {
    profile: profile as CreatorProfile,
    highlights: (highlights ?? []) as CreatorHighlight[],
    posts: (posts ?? []) as CreatorPost[],
    plans: (plans ?? []) as SubscriptionPlan[],
  };
}

export interface BookingsWorkspaceBundle {
  profile: CreatorProfile;
  bookings: CallBooking[];
  availability: AvailabilitySettings;
  overrides: DateOverride[];
  isDemoMode: boolean;
}

export async function fetchShellProfile(supabase: SupabaseClient): Promise<{
  profile: CreatorProfile;
  isDemoMode: boolean;
}> {
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (userId) {
    const { data: ownProfile } = await supabase
      .from("creator_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (ownProfile) {
      return { profile: ownProfile as CreatorProfile, isDemoMode: false };
    }
  }

  const { data: demoProfile } = await supabase
    .from("creator_profiles")
    .select("*")
    .eq("id", DEMO_AANYA_ID)
    .single();

  return { profile: demoProfile as CreatorProfile, isDemoMode: true };
}

export async function fetchDashboardWorkspace(
  supabase: SupabaseClient
): Promise<BookingsWorkspaceBundle> {
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  let profile: CreatorProfile | null = null;
  let isDemoMode = true;

  if (userId) {
    const { data: ownProfile } = await supabase
      .from("creator_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (ownProfile) {
      profile = ownProfile as CreatorProfile;
      isDemoMode = false;
      if (!profile.onboarding_completed) {
        await seedStarterContentForCreator(supabase, profile.id);
      }
    }
  }

  if (!profile) {
    const { data: demoProfile } = await supabase
      .from("creator_profiles")
      .select("*")
      .eq("id", DEMO_AANYA_ID)
      .single();
    profile = demoProfile as CreatorProfile;
    isDemoMode = true;
  }

  const [{ data: bookings }, { data: availability }, { data: overrides }] =
    await Promise.all([
      supabase
        .from("call_bookings")
        .select("*")
        .eq("creator_id", profile.id)
        .order("scheduled_date", { ascending: true }),
      supabase
        .from("availability_settings")
        .select("*")
        .eq("creator_id", profile.id)
        .maybeSingle(),
      supabase
        .from("date_overrides")
        .select("*")
        .eq("creator_id", profile.id)
        .order("start_date", { ascending: true }),
    ]);

  return {
    profile,
    bookings: (bookings ?? []) as CallBooking[],
    availability: (availability as AvailabilitySettings) ?? {
      id: "default",
      creator_id: profile.id,
      timezone: "Asia/Kolkata (IST)",
      weekly_hours: DEFAULT_WEEKLY_HOURS,
      break_minutes: 15,
      notice_hours: 24,
      book_ahead_days: 30,
      video_30_price_inr: 1500,
      voice_15_price_inr: 800,
      brand_30_price_inr: 5000,
    },
    overrides: (overrides ?? []) as DateOverride[],
    isDemoMode,
  };
}
