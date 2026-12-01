"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Heart, ShoppingBag, ChevronLeft, ChevronRight, Edit3 } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

const SLIDES = [
  {
    id: 1,
    tag: "Handcrafted Collection",
    title: "Thoughtful gifts",
    titleAccent: "crafted with love",
    subtitle: "Discover unique, handmade gifts for every occasion, made by artisans who care.",
    ctaText: "Explore Gifts",
    ctaLink: "/search",
    bgGradient: "from-[#F6EFE7] via-[#F6EFE7]/85 to-transparent",
    bgBase: "#F6EFE7",
    image: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=1600",
    imageAlt: "Handmade gift box with ribbon and dried flowers",
    overlayTag: "For someone special ♡",
    badges: [
      { icon: Heart, text: "Handmade with love" },
      { icon: Sparkles, text: "Supporting artisans" },
      { icon: ShoppingBag, text: "Secure & easy payments" },
    ],
  },
  {
    id: 2,
    tag: "Bespoke & Custom Creations",
    title: "Commission unique",
    titleAccent: "bespoke handcrafts",
    subtitle: "Can't find the exact match? Broadcast your vision, upload images or videos, and receive custom quotes directly from verified artisans.",
    ctaText: "Request Custom Creation ✨",
    ctaLink: "/custom-requests/new",
    bgGradient: "from-[#FAF3E8] via-[#FAF3E8]/90 to-transparent",
    bgBase: "#FAF3E8",
    image: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&q=80&w=1600",
    imageAlt: "Artisan crafting ceramic pottery wheel",
    overlayTag: "Bespoke & Made to Order ✦",
    badges: [
      { icon: Edit3, text: "Post custom requirements" },
      { icon: Sparkles, text: "Direct artisan quotes" },
      { icon: ShoppingBag, text: "Protected custom checkout" },
    ],
  },
];

export function HeroCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Auto-slide every 5 seconds (5000ms)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % SLIDES.length);
  };

  const current = SLIDES[currentIndex];

  return (
    <section className="w-full border-b border-[#EFE3D5] relative overflow-hidden transition-colors duration-700" style={{ backgroundColor: current.bgBase }}>
      <div className="max-w-[1400px] mx-auto relative min-h-[400px] md:min-h-[460px] lg:min-h-[500px] flex items-center px-4 sm:px-6 lg:px-8">
        
        {/* Background Artwork Photography bleeding to right edge */}
        <div className="absolute right-0 top-0 bottom-0 w-full lg:w-[60%] h-full transition-opacity duration-700">
          <img 
            src={current.image} 
            alt={current.imageAlt} 
            className="w-full h-full object-cover transition-transform duration-1000 scale-105"
          />
          {/* Gradient Overlay */}
          <div className={`absolute inset-0 bg-gradient-to-r ${current.bgGradient} lg:via-opacity-50`} />
          
          {/* Overlay Tag */}
          <div className="absolute bottom-6 right-8 bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl shadow-xs border border-white/80 text-xs font-serif italic text-stone-800">
            {current.overlayTag}
          </div>
        </div>

        {/* Content Block */}
        <div className="relative z-10 py-10 sm:py-14 md:py-16 max-w-xl space-y-5 animate-in fade-in duration-500 key={currentIndex}">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#EFE3D5]/80 text-[#C04A28] font-bold text-[11px] uppercase tracking-wider border border-[#E8DCD0]">
            {current.tag}
          </span>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-[#332A24] leading-[1.12] font-display">
            {current.title} <br />
            <span className="font-serif italic text-[#C04A28] font-normal">{current.titleAccent}</span>
          </h1>

          <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-md">
            {current.subtitle}
          </p>
          
          <div className="pt-2 flex items-center justify-start gap-4">
            <Link href={current.ctaLink}>
              <Button className="bg-[#C04A28] hover:bg-[#A83E1E] text-white font-bold rounded-full px-8 py-3.5 text-sm sm:text-base flex items-center gap-2.5 shadow-sm transition-all active:scale-95 border-0">
                {current.ctaText} <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          {/* Integrated Trust Badges */}
          <div className="pt-6 border-t border-[#E8DCD0]/80 flex flex-wrap items-center justify-start gap-5 sm:gap-8 text-xs sm:text-sm font-semibold text-stone-700">
            {current.badges.map((b, idx) => {
              const IconComp = b.icon;
              return (
                <div key={idx} className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#EFE3D5] flex items-center justify-center text-[#C04A28] shrink-0">
                    <IconComp className="w-3.5 h-3.5" />
                  </div>
                  <span>{b.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Carousel Navigation Controls */}
        <div className="absolute bottom-4 left-6 z-20 flex items-center gap-3">
          <button
            onClick={handlePrev}
            className="w-8 h-8 rounded-full bg-white/80 hover:bg-white border border-stone-200 flex items-center justify-center text-stone-700 shadow-xs transition-colors"
            aria-label="Previous Slide"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex gap-1.5">
            {SLIDES.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  currentIndex === idx ? "w-6 bg-[#C04A28]" : "w-2 bg-stone-300 hover:bg-stone-400"
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>

          <button
            onClick={handleNext}
            className="w-8 h-8 rounded-full bg-white/80 hover:bg-white border border-stone-200 flex items-center justify-center text-stone-700 shadow-xs transition-colors"
            aria-label="Next Slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </section>
  );
}
