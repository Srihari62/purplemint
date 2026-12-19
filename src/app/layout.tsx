import type { Metadata } from "next";
import {
  Geist,
  Inter,
  Manrope,
  Figtree,
  DM_Sans,
  Urbanist,
} from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Creators.app — Creator Hub, Bookings & Website",
  description:
    "Your creator website, fan & brand bookings, and earnings hub powered by Creators.app.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${inter.variable} ${manrope.variable} ${figtree.variable} ${dmSans.variable} ${urbanist.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-[#18171d] font-[family-name:var(--font-geist-sans)]">
        {children}
      </body>
    </html>
  );
}
