import type { ThemeColorId, ThemeFontId, WeeklyHoursMap, DayName } from "./types";

export const THEME_COLORS: {
  id: ThemeColorId;
  label: string;
  hex: string;
  softHex: string;
}[] = [
  { id: "purple", label: "Purple", hex: "#592EFF", softHex: "#F1EDFF" },
  { id: "charcoal", label: "Charcoal", hex: "#18171D", softHex: "#EFEFF2" },
  { id: "orange", label: "Orange", hex: "#EA580C", softHex: "#FFF1E8" },
  { id: "red", label: "Red", hex: "#E5484D", softHex: "#FFEFEF" },
];

export const THEME_FONTS: {
  id: ThemeFontId;
  label: string;
  cssFamily: string;
}[] = [
  { id: "geist", label: "Geist", cssFamily: "var(--font-geist-sans), sans-serif" },
  { id: "figtree", label: "Figtree", cssFamily: "var(--font-figtree), sans-serif" },
  { id: "dm-sans", label: "DM Sans", cssFamily: "var(--font-dm-sans), sans-serif" },
  { id: "urbanist", label: "Urbanist", cssFamily: "var(--font-urbanist), sans-serif" },
];

export function getThemeColor(id?: string | null) {
  return THEME_COLORS.find((c) => c.id === id) ?? THEME_COLORS[0];
}

export function getThemeFont(id?: string | null) {
  return THEME_FONTS.find((f) => f.id === id) ?? THEME_FONTS[0];
}

export const DAYS_ORDER: DayName[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const DEFAULT_WEEKLY_HOURS: WeeklyHoursMap = {
  Monday: {
    enabled: true,
    slots: [
      { from: "10:00 AM", to: "1:00 PM" },
      { from: "3:00 PM", to: "6:00 PM" },
    ],
  },
  Tuesday: {
    enabled: true,
    slots: [
      { from: "10:00 AM", to: "1:00 PM" },
      { from: "2:00 PM", to: "6:00 PM" },
    ],
  },
  Wednesday: {
    enabled: true,
    slots: [{ from: "10:00 AM", to: "6:00 PM" }],
  },
  Thursday: {
    enabled: true,
    slots: [
      { from: "11:00 AM", to: "1:00 PM" },
      { from: "2:00 PM", to: "6:00 PM" },
    ],
  },
  Friday: {
    enabled: true,
    slots: [{ from: "10:00 AM", to: "4:00 PM" }],
  },
  Saturday: {
    enabled: true,
    slots: [{ from: "11:00 AM", to: "2:00 PM" }],
  },
  Sunday: {
    enabled: false,
    slots: [],
  },
};

export const TIME_OPTIONS = [
  "8:00 AM",
  "8:30 AM",
  "9:00 AM",
  "9:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "12:30 PM",
  "1:00 PM",
  "1:30 PM",
  "2:00 PM",
  "2:30 PM",
  "3:00 PM",
  "3:30 PM",
  "4:00 PM",
  "4:30 PM",
  "5:00 PM",
  "5:30 PM",
  "6:00 PM",
  "6:30 PM",
  "7:00 PM",
  "7:30 PM",
  "8:00 PM",
  "8:30 PM",
  "9:00 PM",
];

export function formatSlotRange(from: string, to: string): string {
  const fromPeriod = from.slice(-2);
  const toPeriod = to.slice(-2);
  if (fromPeriod === toPeriod) {
    return `${from.replace(` ${fromPeriod}`, "")} – ${to}`;
  }
  return `${from} – ${to}`;
}
