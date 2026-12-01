"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/presentation/components/ui/utils";

export interface GiftLoaderProps {
  size?: "sm" | "md" | "lg" | "xl" | "fullScreen";
  text?: string;
  className?: string;
  showStepCaptions?: boolean;
}

const STORYBOARD_STEPS = [
  { id: 1, title: "A gift awaits" },
  { id: 2, title: "The ribbon unties itself" },
  { id: 3, title: "The ribbon unwraps gently" },
  { id: 4, title: "The lid floats open" },
  { id: 5, title: "A personalized surprise appears" },
  { id: 6, title: "Thoughtful custom gifts rise up" },
  { id: 7, title: "Made just for them, with love" },
  { id: 8, title: "Moments of joy in the air" },
  { id: 9, title: "The gifts sink back in" },
  { id: 10, title: "The magic settles" },
  { id: 11, title: "The lid closes gracefully" },
  { id: 12, title: "Ready to surprise again" },
];

export function GiftLoader({
  size = "md",
  text,
  className,
  showStepCaptions = true,
}: GiftLoaderProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Cycle through the 12 steps every 550ms (total cycle duration: ~6.6s)
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStepIndex((prev) => (prev + 1) % STORYBOARD_STEPS.length);
    }, 550);
    return () => clearInterval(interval);
  }, []);

  const currentStep = STORYBOARD_STEPS[currentStepIndex];

  // Size mapping (scaled to half size as requested)
  const dimensions = {
    sm: { box: 20, scale: 0.5 },
    md: { box: 40, scale: 0.85 },
    lg: { box: 65, scale: 1.25 },
    xl: { box: 85, scale: 1.65 },
    fullScreen: { box: 75, scale: 1.45 },
  }[size];

  const content = (
    <div
      role="status"
      aria-label={text || currentStep.title}
      className={cn(
        "flex flex-col items-center justify-center text-center select-none",
        /* COMMENTED OUT CONTAINER BACKGROUND CARD ONLY:
        size === "fullScreen"
          ? "p-8 sm:p-10 rounded-3xl bg-[#FAF5EE]/90 dark:bg-stone-900/90 border border-white/60 dark:border-stone-800 shadow-2xl"
          : "",
        */
        className
      )}
    >
      <div
        className="relative flex items-center justify-center overflow-visible"
        style={{
          width: dimensions.box * 1.5,
          height: dimensions.box * 1.6,
        }}
      >
        {/* Soft Warm Radial Ambient Glow */}
        <motion.div
          className="absolute rounded-full blur-2xl pointer-events-none opacity-70"
          style={{
            width: dimensions.box * 1.3,
            height: dimensions.box * 1.3,
            background:
              "radial-gradient(circle, rgba(253, 224, 71, 0.45) 0%, rgba(245, 158, 11, 0.25) 45%, rgba(225, 29, 72, 0.1) 70%, rgba(255, 255, 255, 0) 85%)",
          }}
          animate={{
            scale: currentStepIndex >= 3 && currentStepIndex <= 9 ? [1, 1.25, 1] : [0.9, 1, 0.9],
            opacity: currentStepIndex >= 3 && currentStepIndex <= 9 ? [0.6, 0.95, 0.6] : [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
        />

        {/* Master Vector Graphic SVG Canvas */}
        <svg
          viewBox="0 0 240 250"
          className="w-full h-full overflow-visible"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Box Cream Body Gradient */}
            <linearGradient id="creamBoxGrad" x1="30" y1="100" x2="210" y2="220" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FAF4EA" />
              <stop offset="60%" stopColor="#F2E6D4" />
              <stop offset="100%" stopColor="#E5D3BD" />
            </linearGradient>

            {/* Lid Cream Gradient */}
            <linearGradient id="creamLidGrad" x1="20" y1="70" x2="220" y2="105" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FCF8F2" />
              <stop offset="50%" stopColor="#F5EBDD" />
              <stop offset="100%" stopColor="#E4D1BA" />
            </linearGradient>

            {/* Navy Satin Ribbon Gradient */}
            <linearGradient id="navyRibbonGrad" x1="0" y1="0" x2="240" y2="240" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="40%" stopColor="#1E293B" />
              <stop offset="80%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>

            {/* Golden Beam Inner Glow Gradient */}
            <linearGradient id="goldenBeam" x1="120" y1="210" x2="120" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.9" />
              <stop offset="40%" stopColor="#FDE047" stopOpacity="0.65" />
              <stop offset="80%" stopColor="#F59E0B" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </linearGradient>

            {/* Soft Shadow Filter */}
            <filter id="boxShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#451A03" floodOpacity="0.18" />
            </filter>

            {/* Tag Leather Gradient */}
            <linearGradient id="tagGrad" x1="0" y1="0" x2="40" y2="30">
              <stop offset="0%" stopColor="#EADBCC" />
              <stop offset="100%" stopColor="#D5C0A7" />
            </linearGradient>
          </defs>

          {/* Ground Shadow */}
          <motion.ellipse
            cx="120"
            cy="225"
            rx="65"
            ry="11"
            fill="#451A03"
            fillOpacity="0.16"
            animate={{
              rx: currentStepIndex >= 3 && currentStepIndex <= 9 ? 72 : 65,
              fillOpacity: currentStepIndex >= 3 && currentStepIndex <= 9 ? 0.12 : 0.16,
            }}
            transition={{ duration: 0.5 }}
          />

          {/* Inner Light Beam (Visible on steps 4 to 10 when lid opens) */}
          {currentStepIndex >= 3 && currentStepIndex <= 9 && (
            <motion.path
              d="M 50 115 L 10 20 L 230 20 L 190 115 Z"
              fill="url(#goldenBeam)"
              initial={{ opacity: 0, scaleY: 0 }}
              animate={{ opacity: [0.6, 0.95, 0.75], scaleY: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            />
          )}

          {/* Floating Sparkles & Heart Particles (Steps 4 to 9) */}
          {currentStepIndex >= 3 && currentStepIndex <= 9 && (
            <g>
              {/* Floating Hearts */}
              <motion.path
                d="M 35 70 C 35 65 30 63 30 68 C 30 72 35 76 35 78 C 35 76 40 72 40 68 C 40 63 35 65 35 70 Z"
                fill="#E11D48"
                animate={{ y: [-5, -25, -35], opacity: [0, 1, 0], scale: [0.6, 1.1, 0.7] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.path
                d="M 205 60 C 205 55 200 53 200 58 C 200 62 205 66 205 68 C 205 66 210 62 210 58 C 210 53 205 55 205 60 Z"
                fill="#F59E0B"
                animate={{ y: [-2, -22, -32], opacity: [0, 0.9, 0], scale: [0.5, 1, 0.6] }}
                transition={{ duration: 1.6, repeat: Infinity, delay: 0.3, ease: "easeInOut" }}
              />
              <motion.path
                d="M 120 30 C 120 26 116 24 116 28 C 116 31 120 34 120 36 C 120 34 124 31 124 28 C 124 24 120 26 120 30 Z"
                fill="#E11D48"
                animate={{ y: [-4, -18, -26], opacity: [0, 1, 0], scale: [0.7, 1.2, 0.8] }}
                transition={{ duration: 2, repeat: Infinity, delay: 0.6, ease: "easeInOut" }}
              />

              {/* Sparkle Stars */}
              <motion.path
                d="M 45 40 Q 46 44 50 45 Q 46 46 45 50 Q 44 46 40 45 Q 44 44 45 40 Z"
                fill="#FEF08A"
                animate={{ scale: [0, 1.2, 0], opacity: [0, 1, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: 0.2 }}
              />
              <motion.path
                d="M 190 40 Q 191 44 195 45 Q 191 46 190 50 Q 189 46 185 45 Q 189 44 190 40 Z"
                fill="#FEF08A"
                animate={{ scale: [0, 1.3, 0], opacity: [0, 1, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, delay: 0.5 }}
              />
            </g>
          )}

          {/* MAIN BOX BASE */}
          <g filter="url(#boxShadow)">
            {/* Box Interior cavity back background */}
            <rect x="42" y="115" width="156" height="105" rx="14" fill="#3D291D" />
            <rect x="44" y="117" width="152" height="101" rx="12" fill="#5C3E2D" opacity="0.6" />

            {/* RISING SURPRISE GIFTS CLUSTER */}
            <g transform="translate(120, 125)">
              {/* Step 5: Couple Photo Frame, Custom Mug, Cushion */}
              {(currentStepIndex === 4 || currentStepIndex === 7 || currentStepIndex === 8) && (
                <motion.g
                  initial={{ y: 25, opacity: 0, scale: 0.5 }}
                  animate={{ y: currentStepIndex === 7 ? -75 : -55, opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                >
                  {/* Photo Frame (Left) */}
                  <g transform="translate(-65, -35) rotate(-8)">
                    <rect x="0" y="0" width="38" height="46" rx="4" fill="#A16207" stroke="#78350F" strokeWidth="2" />
                    <rect x="4" y="4" width="30" height="38" rx="2" fill="#FEF3C7" />
                    {/* Couple Silhouette */}
                    <circle cx="15" cy="18" r="5" fill="#451A03" />
                    <path d="M 8 32 C 8 25 22 25 22 32 Z" fill="#451A03" />
                    <circle cx="24" cy="20" r="4.5" fill="#92400E" />
                    <path d="M 18 32 C 18 26 30 26 30 32 Z" fill="#92400E" />
                  </g>

                  {/* Custom Mug (Center) */}
                  <g transform="translate(-14, -45)">
                    <rect x="0" y="0" width="28" height="30" rx="4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    {/* Handle */}
                    <path d="M 28 6 C 34 6 34 24 28 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
                    {/* Mug Text */}
                    <text x="14" y="12" textAnchor="middle" fontSize="4.5" fontWeight="bold" fill="#1E293B">You&apos;re my</text>
                    <text x="14" y="18" textAnchor="middle" fontSize="4" fontWeight="bold" fill="#E11D48">favorite</text>
                    <text x="14" y="24" textAnchor="middle" fontSize="3.5" fill="#64748B">notification</text>
                  </g>

                  {/* Cushion "Better Together" (Right) */}
                  <g transform="translate(26, -30) rotate(10)">
                    <rect x="0" y="0" width="36" height="36" rx="8" fill="#FDE8E8" stroke="#FCA5A5" strokeWidth="1.5" />
                    <text x="18" y="16" textAnchor="middle" fontSize="5.5" fontWeight="bold" fill="#991B1B">Better</text>
                    <text x="18" y="24" textAnchor="middle" fontSize="5.5" fontWeight="bold" fill="#991B1B">Together</text>
                    <path d="M 18 28 L 19.5 30 L 16.5 30 Z" fill="#E11D48" />
                  </g>
                </motion.g>
              )}

              {/* Step 6: Acrylic LED Frame, Leather Keychain, Candle Jar */}
              {(currentStepIndex === 5 || currentStepIndex === 7 || currentStepIndex === 8) && (
                <motion.g
                  initial={{ y: 25, opacity: 0, scale: 0.5 }}
                  animate={{ y: currentStepIndex === 7 ? -45 : -52, opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                >
                  {/* Engraved Acrylic Frame (Left) */}
                  <g transform="translate(-62, -20) rotate(-4)">
                    <rect x="0" y="0" width="32" height="42" rx="3" fill="#FFFFFF" fillOpacity="0.25" stroke="#FFFFFF" strokeWidth="1.5" />
                    <rect x="4" y="38" width="24" height="8" rx="2" fill="#78350F" />
                    {/* Outline Art & Text */}
                    <circle cx="16" cy="16" r="8" fill="none" stroke="#FDE047" strokeWidth="1" strokeDasharray="2 2" />
                    <text x="16" y="32" textAnchor="middle" fontSize="4.5" fontWeight="bold" fill="#FFFFFF">Arjun &amp; Riya</text>
                  </g>

                  {/* Leather Keychain (Center) */}
                  <g transform="translate(-10, -50)">
                    <circle cx="12" cy="4" r="5" fill="none" stroke="#CBD5E1" strokeWidth="2" />
                    <rect x="4" y="9" width="16" height="28" rx="4" fill="#92400E" stroke="#78350F" strokeWidth="1" />
                    <text x="12" y="20" textAnchor="middle" fontSize="3.5" fill="#FEF3C7">Drive</text>
                    <text x="12" y="25" textAnchor="middle" fontSize="3.5" fill="#FEF3C7">safe</text>
                  </g>

                  {/* Custom Candle Jar (Right) */}
                  <g transform="translate(28, -25)">
                    <rect x="0" y="0" width="26" height="28" rx="5" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="1.5" />
                    <rect x="2" y="-4" width="22" height="5" rx="2" fill="#78350F" />
                    {/* Label */}
                    <rect x="4" y="8" width="18" height="14" rx="2" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.8" />
                    <text x="13" y="14" textAnchor="middle" fontSize="4" fontWeight="bold" fill="#451A03">Our Story</text>
                  </g>
                </motion.g>
              )}

              {/* Step 7: Photo Grid Cushion, Jewelry Box & Necklace, Calendar */}
              {(currentStepIndex === 6 || currentStepIndex === 7 || currentStepIndex === 8) && (
                <motion.g
                  initial={{ y: 25, opacity: 0, scale: 0.5 }}
                  animate={{ y: currentStepIndex === 7 ? -80 : -58, opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                >
                  {/* Photo Grid Cushion (Left) */}
                  <g transform="translate(-70, -45) rotate(-6)">
                    <rect x="0" y="0" width="38" height="38" rx="8" fill="#F5F5F4" stroke="#E7E5E4" strokeWidth="1.5" />
                    <rect x="4" y="4" width="14" height="14" rx="2" fill="#F43F5E" />
                    <rect x="20" y="4" width="14" height="14" rx="2" fill="#0EA5E9" />
                    <rect x="4" y="20" width="14" height="14" rx="2" fill="#EAB308" />
                    <rect x="20" y="20" width="14" height="14" rx="2" fill="#10B981" />
                  </g>

                  {/* Open Velvet Jewelry Box & Gold Heart Necklace (Center) */}
                  <g transform="translate(-16, -60)">
                    <rect x="0" y="10" width="32" height="22" rx="4" fill="#0F172A" stroke="#1E293B" strokeWidth="1.5" />
                    <path d="M 0 10 L 16 0 L 32 10 Z" fill="#1E293B" />
                    <text x="16" y="8" textAnchor="middle" fontSize="4" fontWeight="bold" fill="#FACC15">SARA</text>
                    {/* Gold Chain & Heart Pendant */}
                    <path d="M 10 16 Q 16 26 22 16" fill="none" stroke="#FACC15" strokeWidth="1.2" />
                    <path d="M 16 24 C 16 22 13 21 13 23.5 C 13 25.5 16 27.5 16 28.5 C 16 27.5 19 25.5 19 23.5 C 19 21 16 22 16 24 Z" fill="#FACC15" />
                  </g>

                  {/* Desk Calendar (Right) */}
                  <g transform="translate(24, -48) rotate(8)">
                    <path d="M 4 36 L 10 4 L 32 4 L 38 36 Z" fill="#FEF3C7" stroke="#FDE68A" strokeWidth="1.5" />
                    <text x="21" y="16" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#E11D48">365</text>
                    <text x="21" y="22" textAnchor="middle" fontSize="3.5" fontWeight="bold" fill="#1E293B">reasons</text>
                    <text x="21" y="27" textAnchor="middle" fontSize="3.5" fill="#E11D48">I love you</text>
                  </g>
                </motion.g>
              )}
            </g>

            {/* Box Front Face Shell */}
            <rect
              x="40"
              y="115"
              width="160"
              height="105"
              rx="16"
              fill="url(#creamBoxGrad)"
            />

            {/* Vertical Navy Ribbon on Box Front */}
            <rect x="105" y="115" width="30" height="105" fill="url(#navyRibbonGrad)" />
            <rect x="115" y="115" width="4" height="105" fill="#FFFFFF" opacity="0.18" />

            {/* Engraved Logo "t˚" on Box Front */}
            <text x="175" y="195" textAnchor="middle" fontSize="18" fontFamily="serif" fontWeight="bold" fill="#B8865A" opacity="0.85">t˚</text>
          </g>

          {/* FLOATING LID & BOW ASSEMBLY */}
          <motion.g
            animate={{
              y: currentStepIndex >= 3 && currentStepIndex <= 10 ? -42 : 0,
              rotate: currentStepIndex >= 3 && currentStepIndex <= 10 ? -12 : 0,
            }}
            transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
            style={{ transformOrigin: "120px 105px" }}
          >
            {/* Lid Main Rect */}
            <rect
              x="30"
              y="90"
              width="180"
              height="28"
              rx="10"
              fill="url(#creamLidGrad)"
              filter="url(#boxShadow)"
            />
            {/* Lid Navy Ribbon Strip */}
            <rect x="105" y="90" width="30" height="28" fill="url(#navyRibbonGrad)" />
            <rect x="115" y="90" width="4" height="28" fill="#FFFFFF" opacity="0.2" />

            {/* Hanging "tinted" Tag */}
            <g transform="translate(155, 104) rotate(14)">
              {/* String */}
              <line x1="0" y1="-12" x2="6" y2="4" stroke="#78350F" strokeWidth="1" />
              {/* Tag Body */}
              <rect x="0" y="4" width="28" height="18" rx="3" fill="url(#tagGrad)" stroke="#B8865A" strokeWidth="1" />
              <circle cx="5" cy="13" r="1.5" fill="#78350F" />
              <text x="16" y="16" textAnchor="middle" fontSize="6.5" fontFamily="serif" fontStyle="italic" fontWeight="bold" fill="#78350F">tinted</text>
            </g>

            {/* Navy Bow Unknotting & Rewrapping Animation */}
            <g transform="translate(120, 90)">
              {/* Tied Bow Loops (Steps 1, 11, 12) */}
              {(currentStepIndex <= 1 || currentStepIndex >= 10) && (
                <motion.g
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.4 }}
                >
                  {/* Left Loop */}
                  <path
                    d="M 0 0 C -28 -24, -48 -6, -16 3 C -6 6, 0 0, 0 0 Z"
                    fill="url(#navyRibbonGrad)"
                    stroke="#475569"
                    strokeWidth="1"
                  />
                  {/* Right Loop */}
                  <path
                    d="M 0 0 C 28 -24, 48 -6, 16 3 C 6 6, 0 0, 0 0 Z"
                    fill="url(#navyRibbonGrad)"
                    stroke="#475569"
                    strokeWidth="1"
                  />
                  {/* Left Ribbon Tail */}
                  <path d="M -5 3 Q -24 20 -32 36 Q -22 34 -14 26 Z" fill="url(#navyRibbonGrad)" />
                  {/* Right Ribbon Tail */}
                  <path d="M 5 3 Q 24 20 45 28 Q 36 24 24 16 Z" fill="url(#navyRibbonGrad)" />
                  {/* Knot Center */}
                  <circle cx="0" cy="0" r="8" fill="url(#navyRibbonGrad)" stroke="#64748B" strokeWidth="1" />
                </motion.g>
              )}

              {/* Untied Floating Ribbons (Steps 2 to 10) */}
              {currentStepIndex >= 1 && currentStepIndex <= 9 && (
                <g>
                  {/* Left Flowing Ribbon Strand */}
                  <motion.path
                    d="M 0 0 Q -45 -30 -75 -10 Q -95 10 -110 -20"
                    fill="none"
                    stroke="url(#navyRibbonGrad)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    animate={{
                      d: [
                        "M 0 0 Q -45 -30 -75 -10 Q -95 10 -110 -20",
                        "M 0 0 Q -50 -40 -85 -15 Q -105 20 -120 -10",
                        "M 0 0 Q -45 -30 -75 -10 Q -95 10 -110 -20",
                      ],
                    }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                  />

                  {/* Right Flowing Ribbon Strand */}
                  <motion.path
                    d="M 0 0 Q 45 -35 80 -15 Q 100 15 115 -15"
                    fill="none"
                    stroke="url(#navyRibbonGrad)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    animate={{
                      d: [
                        "M 0 0 Q 45 -35 80 -15 Q 100 15 115 -15",
                        "M 0 0 Q 55 -45 90 -20 Q 110 25 125 -5",
                        "M 0 0 Q 45 -35 80 -15 Q 100 15 115 -15",
                      ],
                    }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                  />
                </g>
              )}
            </g>
          </motion.g>
        </svg>
      </div>

      {/* Step Captions & Loader Text */}
      <div className="mt-2 flex flex-col items-center space-y-0.5">
        <AnimatePresence mode="wait">
          <motion.p
            key={currentStep.id}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.25 }}
            className={cn(
              "font-medium tracking-tight text-stone-800 dark:text-stone-100",
              size === "sm"
                ? "text-[10px]"
                : size === "lg" || size === "xl" || size === "fullScreen"
                ? "text-sm font-semibold"
                : "text-xs font-semibold"
            )}
          >
            {text || `${currentStep.id}. ${currentStep.title}`}
          </motion.p>
        </AnimatePresence>

        {showStepCaptions && !text && (
          <div className="flex items-center gap-1 pt-0.5">
            {STORYBOARD_STEPS.map((step, idx) => (
              <span
                key={step.id}
                className={cn(
                  "h-1 rounded-full transition-all duration-300",
                  idx === currentStepIndex
                    ? "w-4 bg-[#C04A28]"
                    : "w-1 bg-stone-300 dark:bg-stone-700"
                )}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (size === "fullScreen") {
    return (
      <div className="fixed inset-0 z-[99999] flex items-center justify-center backdrop-blur-md transition-all">
        {/* COMMENTED OUT CONTAINER BACKGROUND COLOR ONLY:
        bg-[#FAF5EE]/80 dark:bg-stone-950/80
        */}
        {content}
      </div>
    );
  }

  return content;
}

export default GiftLoader;
