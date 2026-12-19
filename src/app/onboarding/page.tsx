"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LoFiLandingBackdrop } from "@/components/LoFiLandingBackdrop";
import { seedStarterContentForCreator, sha256Hex } from "@/lib/workspace";

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);

  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "taken" | "invalid"
  >("idle");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [cropError, setCropError] = useState<string | null>(null);
  const [cropSaving, setCropSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    firstName?: string;
    lastName?: string;
    username?: string;
  }>({});
  const [saving, setSaving] = useState(false);

  // Crop modal state (Figma 1:2506)
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1.15);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const cleanUsername = username
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");

  useEffect(() => {
    let active = true;
    async function prefillExisting() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !active) return;

      const { data: existing } = await supabase
        .from("creator_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing && active) {
        if (existing.onboarding_completed) {
          router.replace("/bookings");
          return;
        }
        setFirstName(existing.first_name || "");
        setLastName(existing.last_name || "");
        setUsername(existing.username || "");
        setAvatarDataUrl(existing.avatar_url || null);
      }
    }
    prefillExisting();
    return () => {
      active = false;
    };
  }, [router, supabase]);

  useEffect(() => {
    if (!cleanUsername || cleanUsername.length < 3) return;

    const timer = setTimeout(async () => {
      const { data, error } = await supabase.rpc("check_username_available", {
        p_username: cleanUsername,
      });
      if (error) {
        setUsernameStatus("available");
      } else {
        setUsernameStatus(data ? "available" : "taken");
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [cleanUsername, supabase]);

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    setCropError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/jpg"].includes(file.type)) {
      setUploadError("Invalid file type. Please upload a PNG or JPG image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File too large. Image must be under 5 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setUploadError("Could not read file. Please try another PNG or JPG.");
    };
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      if (!dataUrl) {
        setUploadError("Could not process image. Please try again.");
        return;
      }
      const img = new Image();
      img.onerror = () => {
        setUploadError("Invalid image file. Please select a valid PNG or JPG.");
      };
      img.onload = () => {
        if (img.width < 300 || img.height < 300) {
          setUploadError("Image must be at least 300 × 300px.");
          return;
        }
        setCropZoom(1.1);
        setCropOffset({ x: 0, y: 0 });
        setCropSrc(dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function handleSaveCrop() {
    if (!cropSrc || cropSaving) return;
    setCropError(null);
    setCropSaving(true);
    const img = new Image();
    img.onerror = () => {
      setCropSaving(false);
      setCropError("Upload failed. Could not process photo — please retry.");
    };
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 400;
        canvas.height = 400;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Canvas context unavailable");
        }
        const minSide = Math.min(img.width, img.height);
        const drawSize = minSide / cropZoom;
        const cx = img.width / 2 - (cropOffset.x / 280) * drawSize;
        const cy = img.height / 2 - (cropOffset.y / 280) * drawSize;
        ctx.drawImage(
          img,
          cx - drawSize / 2,
          cy - drawSize / 2,
          drawSize,
          drawSize,
          0,
          0,
          400,
          400
        );
        const exported = canvas.toDataURL("image/jpeg", 0.9);
        setAvatarDataUrl(exported);
        setCropSrc(null);
      } catch {
        setCropError("Upload failed. Please check your image and try again.");
      } finally {
        setCropSaving(false);
      }
    };
    img.src = cropSrc;
  }

  const canContinue =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    cleanUsername.length >= 3 &&
    usernameStatus !== "taken" &&
    !saving;

  async function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const nextFieldErrors: { firstName?: string; lastName?: string; username?: string } = {};
    if (!firstName.trim()) nextFieldErrors.firstName = "First name is required.";
    if (!lastName.trim()) nextFieldErrors.lastName = "Last name is required.";
    if (!cleanUsername) {
      nextFieldErrors.username = "Please choose a username.";
    } else if (cleanUsername.length < 3) {
      nextFieldErrors.username = "Username must be at least 3 characters.";
    } else if (usernameStatus === "taken") {
      nextFieldErrors.username = `That username is already taken. Try ${cleanUsername}2 or another handle.`;
    }

    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0 || saving) {
      return;
    }

    setSaving(true);
    setSubmitError(null);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        // Fallback: store onboarding draft in sessionStorage & continue preview
        sessionStorage.setItem(
          "creators_draft_profile",
          JSON.stringify({
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            display_name: `${firstName.trim()} ${lastName.trim()}`,
            username: cleanUsername,
            avatar_url: avatarDataUrl || "/assets/5ccaa3ddcf870702.png",
          })
        );
        router.push("/preview");
        return;
      }

      const displayName = `${firstName.trim()} ${lastName.trim()}`;
      const avatar = avatarDataUrl || "/assets/5ccaa3ddcf870702.png";

      const { data: savedProfile, error: upsertErr } = await supabase
        .from("creator_profiles")
        .upsert(
          {
            user_id: user.id,
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            display_name: displayName,
            username: cleanUsername,
            bio: "Yoga teacher & wellness coach · slow living advocate. Sharing what’s helping me build a life that feels good, one mindful step at a time",
            avatar_url: avatar,
            hero_image_url: "/assets/c3c26e70da48ecd9.png",
            verified: true,
            theme_color: "purple",
            theme_font: "geist",
            onboarding_completed: false,
            is_demo: false,
          },
          { onConflict: "user_id" }
        )
        .select("*")
        .single();

      if (upsertErr) {
        setSubmitError(upsertErr.message);
        return;
      }

      const pendingPhone =
        typeof window !== "undefined"
          ? sessionStorage.getItem("creators_pending_phone")
          : null;

      await supabase.from("creator_contacts").upsert(
        {
          creator_id: savedProfile.id,
          user_id: user.id,
          email: user.email?.endsWith("@phone.creators.app") ? null : user.email ?? null,
          phone: pendingPhone || user.phone || null,
        },
        { onConflict: "user_id" }
      );

      if (user.email) {
        const hash = await sha256Hex(user.email);
        await supabase.from("account_directory").upsert(
          {
            identifier_hash: hash,
            user_id: user.id,
            onboarding_completed: false,
          },
          { onConflict: "identifier_hash" }
        );
      }

      await seedStarterContentForCreator(supabase, savedProfile.id);
      router.push("/preview");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 overflow-hidden">
      <LoFiLandingBackdrop />
      <div className="fixed inset-0 backdrop-blur-[9.3px] bg-[#ffffff80]" />

      {/* 3f Card — 440px rounded-16px px-40px py-48px */}
      <form
        onSubmit={handleContinue}
        className="relative z-10 flex w-full max-w-[440px] flex-col items-center gap-[24px] rounded-[16px] border border-[#e2e0e6] bg-white px-[40px] py-[48px] shadow-[0px_4px_16px_0px_#0000000f]"
      >
        <div className="flex flex-col items-center gap-[8px] text-center">
          <h1 className="font-[family-name:var(--font-inter)] text-[28px] font-bold leading-normal text-[#353241]">
            Complete your profile
          </h1>
          <p className="font-[family-name:var(--font-inter)] text-[14px] text-[#5f5f69]">
            This is how fans will see you.
          </p>
        </div>

        {/* Avatar Upload */}
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="relative size-[90px] cursor-pointer group"
            aria-label="Upload profile photo"
          >
            <div className="flex size-[90px] items-center justify-center overflow-hidden rounded-full bg-[#d9d9d9]">
              {avatarDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatarDataUrl}
                  alt="Avatar preview"
                  className="size-full object-cover"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src="/assets/5e11e6f6cd18b415.svg"
                  alt=""
                  className="size-[45px]"
                />
              )}
            </div>
            <span className="absolute right-0 bottom-0 flex size-[22px] items-center justify-center rounded-full bg-[#353241] text-[14px] font-bold text-white shadow-sm group-hover:scale-105 transition-transform">
              +
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg"
            onChange={handleFileSelected}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              setUploadError(null);
              setCropZoom(1.1);
              setCropOffset({ x: 0, y: 0 });
              setCropSrc("/assets/5ccaa3ddcf870702.png");
            }}
            className="text-[11px] font-medium text-[#6c6c77] hover:text-[#18171d] underline cursor-pointer"
          >
            Or try sample portrait
          </button>

          {uploadError && (
            <div className="mt-1 flex items-center gap-1.5 rounded-[8px] border border-[#f5c6c6] bg-[#fce9e9] px-3 py-1.5 text-[12px] font-medium text-[#d94848]">
              <span>!</span>
              <span>{uploadError}</span>
            </div>
          )}
        </div>

        {/* Name Row */}
        <div className="flex w-full gap-[12px]">
          <div className="flex flex-1 flex-col gap-[6px]">
            <label className="font-[family-name:var(--font-inter)] text-[13px] font-medium text-[#5f5f69]">
              First Name
            </label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => {
                setFirstName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, firstName: undefined }));
              }}
              placeholder="First name"
              className={`h-[56px] w-full rounded-[8px] border bg-white px-[16px] text-[16px] text-[#353241] placeholder:text-[#6c6c77] focus:outline-none ${
                fieldErrors.firstName
                  ? "border-[#d94848]"
                  : "border-[#e2e0e6] focus:border-[#18171d]"
              }`}
            />
            {fieldErrors.firstName && (
              <span className="text-[12px] text-[#d94848]">{fieldErrors.firstName}</span>
            )}
          </div>
          <div className="flex flex-1 flex-col gap-[6px]">
            <label className="font-[family-name:var(--font-inter)] text-[13px] font-medium text-[#5f5f69]">
              Last Name
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => {
                setLastName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, lastName: undefined }));
              }}
              placeholder="Last name"
              className={`h-[56px] w-full rounded-[8px] border bg-white px-[16px] text-[16px] text-[#353241] placeholder:text-[#6c6c77] focus:outline-none ${
                fieldErrors.lastName
                  ? "border-[#d94848]"
                  : "border-[#e2e0e6] focus:border-[#18171d]"
              }`}
            />
            {fieldErrors.lastName && (
              <span className="text-[12px] text-[#d94848]">{fieldErrors.lastName}</span>
            )}
          </div>
        </div>

        {/* Username */}
        <div className="flex w-full flex-col gap-[6px]">
          <label className="font-[family-name:var(--font-inter)] text-[13px] font-medium text-[#5f5f69]">
            Username
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => {
              const next = e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, "");
              setUsername(next);
              setFieldErrors((prev) => ({ ...prev, username: undefined }));
              if (!next) setUsernameStatus("idle");
              else if (next.length < 3) setUsernameStatus("invalid");
              else setUsernameStatus("checking");
            }}
            placeholder="Choose a username"
            className={`h-[56px] w-full rounded-[8px] border bg-white px-[16px] text-[16px] text-[#353241] placeholder:text-[#6c6c77] focus:outline-none ${
              usernameStatus === "taken" || usernameStatus === "invalid" || fieldErrors.username
                ? "border-[#d94848]"
                : "border-[#e2e0e6] focus:border-[#18171d]"
            }`}
          />
          {fieldErrors.username && (
            <span className="text-[12px] font-medium text-[#d94848]">
              {fieldErrors.username}
            </span>
          )}
        </div>

        <div className="flex w-full items-center justify-between text-[12px]">
          <span className="text-[#6c6c77]">
            creators.app/{cleanUsername || "username"}
          </span>
          {usernameStatus === "checking" && (
            <span className="text-[#6c6c77]">Checking...</span>
          )}
          {usernameStatus === "available" && (
            <span className="font-medium text-[#1a9e58]">Available</span>
          )}
          {usernameStatus === "taken" && (
            <span className="font-medium text-[#d94848]">Username taken</span>
          )}
          {usernameStatus === "invalid" && (
            <span className="font-medium text-[#d94848]">Min 3 characters</span>
          )}
        </div>

        {submitError && (
          <p className="w-full text-[13px] text-[#d94848]">{submitError}</p>
        )}

        <button
          type="submit"
          aria-disabled={!canContinue}
          className={`flex h-[48px] w-full items-center justify-center rounded-[8px] px-[24px] text-[16px] font-medium transition-colors cursor-pointer ${
            canContinue
              ? "bg-[#18171d] text-white hover:bg-[#2b2933]"
              : "bg-[#e5e5e8] text-[#a6a6ad]"
          }`}
        >
          {saving ? "Saving..." : "Continue"}
        </button>
      </form>

      {/* Crop Photo Modal (Figma 1:2506) */}
      {cropSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4">
          <div className="flex w-full max-w-[440px] flex-col items-center gap-[20px] rounded-[20px] bg-white p-[32px] shadow-[0px_12px_40px_0px_#00000040]">
            <h2 className="font-[family-name:var(--font-inter)] text-[22px] font-bold text-[#353241]">
              Crop your photo
            </h2>
            <p className="text-center font-[family-name:var(--font-inter)] text-[13px] text-[#5f5f69]">
              For best results, use a PNG or JPG image at least 300 × 300px.
            </p>

            {/* 376x376 crop frame with circular cutout & dim overlay */}
            <div
              onPointerDown={(e) => {
                dragStartRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  ox: cropOffset.x,
                  oy: cropOffset.y,
                };
              }}
              onPointerMove={(e) => {
                if (!dragStartRef.current) return;
                const dx = e.clientX - dragStartRef.current.x;
                const dy = e.clientY - dragStartRef.current.y;
                setCropOffset({
                  x: Math.max(-80, Math.min(80, dragStartRef.current.ox + dx)),
                  y: Math.max(-80, Math.min(80, dragStartRef.current.oy + dy)),
                });
              }}
              onPointerUp={() => {
                dragStartRef.current = null;
              }}
              onPointerLeave={() => {
                dragStartRef.current = null;
              }}
              className="relative size-[376px] overflow-hidden rounded-[12px] bg-[#18171d] cursor-grab active:cursor-grabbing select-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cropSrc}
                alt="Crop preview"
                draggable={false}
                style={{
                  transform: `translate(${cropOffset.x}px, ${cropOffset.y}px) scale(${cropZoom})`,
                }}
                className="size-full object-cover transition-transform duration-75"
              />
              {/* Dimming mask with crisp 280px circular crop aperture */}
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-1/2 size-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_999px_rgba(24,23,29,0.55)]"
              />
            </div>

            {/* Zoom slider */}
            <div className="flex w-full items-center gap-[12px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/ddb427918660b617.svg" alt="" className="size-[16px]" />
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.05}
                value={cropZoom}
                onChange={(e) => setCropZoom(Number(e.target.value))}
                className="crop-slider flex-1"
                aria-label="Zoom image"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/eeaab4feffcb22a3.svg" alt="" className="size-[20px]" />
            </div>

            {cropError && (
              <div className="flex w-full items-center justify-between gap-2 rounded-[8px] border border-[#f5c6c6] bg-[#fce9e9] px-3 py-2 text-[12px] font-medium text-[#d94848]">
                <span>{cropError}</span>
                <button
                  type="button"
                  onClick={handleSaveCrop}
                  className="font-semibold underline cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="flex w-full items-center gap-[12px]">
              <button
                type="button"
                onClick={() => {
                  setCropError(null);
                  setCropSrc(null);
                }}
                className="flex-1 py-[14px] text-[14px] font-medium text-[#5f5f69] hover:text-[#18171d] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCrop}
                disabled={cropSaving}
                className="flex h-[48px] flex-1 items-center justify-center rounded-[8px] bg-[#18171d] text-[16px] font-medium text-white hover:bg-[#2b2933] disabled:opacity-60 cursor-pointer"
              >
                {cropSaving ? "Saving..." : cropError ? "Retry upload" : "Save Photo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
