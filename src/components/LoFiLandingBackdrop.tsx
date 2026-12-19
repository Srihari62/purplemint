"use client";

import Link from "next/link";

export function LoFiLandingBackdrop({ interactive = false }: { interactive?: boolean }) {
  if (!interactive) {
    return (
      <div aria-hidden className="fixed inset-0 pointer-events-none select-none overflow-hidden bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/9b8c3e16adcff8f9.png"
          alt=""
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#18171d] flex flex-col">
      {/* Top Navbar with crisp Creators.app logo mark */}
      <header className="sticky top-0 z-20 h-[72px] w-full bg-white/95 backdrop-blur border-b border-[#e2e0e6]">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-[28px] items-center justify-center rounded-[7px] bg-[#18171d] text-[14px] font-bold text-white shadow-xs">
              C
            </span>
            <span className="text-[18px] font-bold tracking-[-0.02em] text-[#18171d]">
              Creators.app
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[14px] font-medium text-[#5f5f69]">
            <Link href="/aanya" className="hover:text-[#18171d] transition-colors">
              Creator Site
            </Link>
            <Link href="/bookings" className="hover:text-[#18171d] transition-colors">
              Bookings
            </Link>
            <Link href="/bookings/availability" className="hover:text-[#18171d] transition-colors">
              Availability
            </Link>
            <Link href="/book/aanya" className="hover:text-[#18171d] transition-colors">
              Public Booking
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/auth"
              className="rounded-[8px] px-4 py-2 text-[14px] font-semibold text-[#353241] hover:bg-[#f1f0ec] transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/auth"
              className="rounded-[8px] bg-[#18171d] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#2b2933] transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Lo-Fi Hero & Feature Blocks */}
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-16 px-6 py-16">
        <section className="mx-auto flex max-w-[740px] flex-col items-center text-center gap-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e2e0e6] bg-[#f5f6f9] px-3.5 py-1.5 text-[12px] font-medium text-[#353241]">
            One link for your creator business
          </span>
          <h1 className="text-[44px] md:text-[54px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18171d]">
            Everything your fans &amp; brands need in one home.
          </h1>
          <p className="max-w-[560px] text-[17px] leading-[1.6] text-[#5f5f69]">
            Launch your branded creator website, accept 1:1 fan &amp; brand calls, offer paid memberships, and manage your schedule in one place.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/auth"
              className="inline-flex h-[48px] items-center justify-center rounded-[10px] bg-[#18171d] px-7 text-[15px] font-semibold text-white hover:bg-[#2b2933] transition-colors"
            >
              Create your page
            </Link>
            <Link
              href="/aanya"
              className="inline-flex h-[48px] items-center justify-center rounded-[10px] border border-[#e2e0e6] bg-white px-6 text-[15px] font-semibold text-[#18171d] hover:bg-[#fafaf8] transition-colors"
            >
              View Maya Chen Demo
            </Link>
            <Link
              href="/bookings"
              className="inline-flex h-[48px] items-center justify-center rounded-[10px] border border-[#e2e0e6] bg-[#fafaf8] px-6 text-[15px] font-semibold text-[#353241] hover:bg-[#f1f0ec] transition-colors"
            >
              Open Bookings Dashboard
            </Link>
          </div>
        </section>

        {/* Lo-Fi Grayscale Preview Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/auth"
            className="group rounded-[16px] border border-[#e2e0e6] bg-[#fafaf8] p-6 transition hover:border-[#18171d]/30"
          >
            <div className="mb-4 h-36 rounded-[12px] bg-[#f1f0ec] p-4 flex flex-col justify-between">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-full bg-[#e2e0e6]" />
                <div className="h-3 w-28 rounded bg-[#e2e0e6]" />
              </div>
              <div className="space-y-2">
                <div className="h-2.5 w-full rounded bg-[#e2e0e6]" />
                <div className="h-2.5 w-2/3 rounded bg-[#e2e0e6]" />
              </div>
            </div>
            <h2 className="text-[16px] font-semibold text-[#18171d] group-hover:text-[#592eff] transition-colors">
              01 · Auth, Onboarding &amp; Website Builder
            </h2>
            <p className="mt-1.5 text-[14px] text-[#5f5f69]">
              Email &amp; phone OTP sign-up, interactive photo cropper, and live website theme customization.
            </p>
          </Link>

          <Link
            href="/aanya"
            className="group rounded-[16px] border border-[#e2e0e6] bg-[#fafaf8] p-6 transition hover:border-[#18171d]/30"
          >
            <div className="mb-4 h-36 rounded-[12px] bg-[#f1f0ec] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 rounded bg-[#e2e0e6]" />
                <div className="h-6 w-14 rounded-md bg-[#592eff]/20" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-16 rounded-lg bg-[#e2e0e6]" />
                <div className="h-16 rounded-lg bg-[#e2e0e6]" />
                <div className="h-16 rounded-lg bg-[#e2e0e6]" />
              </div>
            </div>
            <h2 className="text-[16px] font-semibold text-[#18171d] group-hover:text-[#592eff] transition-colors">
              1a · Creator Public Website
            </h2>
            <p className="mt-1.5 text-[14px] text-[#5f5f69]">
              Profile hero, highlights, pinned bento gallery, subscriptions, and fan enquiries.
            </p>
          </Link>

          <Link
            href="/bookings"
            className="group rounded-[16px] border border-[#e2e0e6] bg-[#fafaf8] p-6 transition hover:border-[#18171d]/30"
          >
            <div className="mb-4 h-36 rounded-[12px] bg-[#f1f0ec] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="h-3 w-32 rounded bg-[#e2e0e6]" />
                <div className="h-5 w-16 rounded-full bg-[#fff4e5]" />
              </div>
              <div className="flex gap-2">
                <div className="h-14 flex-1 rounded-lg bg-white border border-[#e2e0e6]" />
                <div className="h-14 w-24 rounded-lg bg-[#18171d]" />
              </div>
            </div>
            <h2 className="text-[16px] font-semibold text-[#18171d] group-hover:text-[#592eff] transition-colors">
              02 · Bookings &amp; Availability
            </h2>
            <p className="mt-1.5 text-[14px] text-[#5f5f69]">
              Manage fan &amp; brand call requests, view details drawer, decline workflow, weekly hours &amp; time off.
            </p>
          </Link>
        </section>
      </main>
    </div>
  );
}
