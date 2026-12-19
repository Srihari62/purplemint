export type ThemeColorId = "purple" | "charcoal" | "orange" | "red";
export type ThemeFontId = "geist" | "figtree" | "dm-sans" | "urbanist";

export interface CreatorProfile {
  id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  display_name: string;
  username: string;
  bio: string;
  avatar_url: string | null;
  hero_image_url: string | null;
  verified: boolean;
  theme_color: ThemeColorId;
  theme_font: ThemeFontId;
  onboarding_completed: boolean;
  bookings_setup_completed: boolean;
  is_demo: boolean;
  follower_count: number;
  instagram_followers: number;
  ai_agent_enabled: boolean;
  barter_enabled: boolean;
  barter_min_value_inr: number;
  barter_notes: string | null;
}

export interface CreatorHighlight {
  id: string;
  creator_id: string;
  label: string;
  image_url: string;
  sort_order: number;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface CreatorPost {
  id: string;
  creator_id: string;
  post_type: "carousel" | "text" | "photo" | "video_portrait" | "video_landscape" | "poll" | "audio";
  visibility: "public" | "members" | "ppv";
  is_pinned: boolean;
  is_new: boolean;
  caption: string;
  body_text: string | null;
  media_urls: string[];
  duration_label: string | null;
  ppv_price_inr: number | null;
  poll_options: PollOption[] | null;
  time_label: string;
  sort_order: number;
}

export interface SubscriptionPlan {
  id: string;
  creator_id: string;
  name: string;
  price_inr: number;
  description: string;
  sort_order: number;
}

export interface CallBooking {
  id: string;
  creator_id: string;
  audience: "fan" | "brand";
  requester_name: string;
  requester_handle: string;
  requester_avatar_url: string | null;
  requester_badge: string | null;
  call_type: "video" | "voice";
  duration_min: number;
  price_inr: number;
  scheduled_date: string;
  scheduled_label: string;
  time_range: string;
  status: "pending" | "upcoming" | "declined" | "cancelled" | "completed";
  respond_deadline_label: string | null;
  slot_conflict_note: string | null;
  message: string;
  decline_reason: string | null;
  decline_note: string | null;
  send_booking_link: boolean;
  is_next_call: boolean;
  join_state: "locked" | "open_lobby" | "live";
  join_countdown_label: string | null;
  ai_summary: string | null;
}

export type DayName =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

export interface TimeSlotBlock {
  from: string;
  to: string;
}

export interface DayAvailability {
  enabled: boolean;
  slots: TimeSlotBlock[];
}

export type WeeklyHoursMap = Record<DayName, DayAvailability>;

export interface AvailabilitySettings {
  id: string;
  creator_id: string;
  timezone: string;
  weekly_hours: WeeklyHoursMap;
  break_minutes: number;
  notice_hours: number;
  book_ahead_days: number;
  video_30_price_inr: number;
  voice_15_price_inr: number;
  brand_30_price_inr: number;
}

export interface DateOverride {
  id: string;
  creator_id: string;
  date_range_label: string;
  month_label: string;
  day_range_label: string;
  start_date: string;
  end_date: string;
  note: string;
  is_unavailable: boolean;
  custom_hours: string | null;
}
