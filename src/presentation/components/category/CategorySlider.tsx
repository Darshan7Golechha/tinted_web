"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Category {
  name: string;
  image: string;
}

export function CategorySlider({ categories }: { categories: Category[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 5);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 5);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (el) {
      el.addEventListener("scroll", checkScroll);
      window.addEventListener("resize", checkScroll);
    }
    return () => {
      if (el) el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, []);

  const handleScroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const scrollAmount = scrollRef.current.clientWidth * 0.7;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-6">
      {/* Section Header with title & chevrons placed with generous gap */}
      <div className="flex items-start sm:items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl md:text-2xl font-bold text-[#332A24] font-display">
            Shop by Category
          </h2>
          <p className="text-xs md:text-sm text-[#7D6E65] line-clamp-2 sm:line-clamp-none">
            Find the perfect gift from our specially curated categories.
          </p>
        </div>

        {/* Scroll Chevrons placed on top-right with gap */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleScroll("left")}
            disabled={!canScrollLeft}
            className="w-9 h-9 rounded-full bg-white border border-[#EFE6DC] shadow-2xs flex items-center justify-center text-stone-700 hover:text-[#C04A28] hover:border-[#C04A28] transition-all disabled:opacity-30 disabled:cursor-not-allowed active:scale-95"
            aria-label="Scroll categories left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleScroll("right")}
            disabled={!canScrollRight}
            className="w-9 h-9 rounded-full bg-white border border-[#EFE6DC] shadow-2xs flex items-center justify-center text-stone-700 hover:text-[#C04A28] hover:border-[#C04A28] transition-all disabled:opacity-30 disabled:cursor-not-allowed active:scale-95"
            aria-label="Scroll categories right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Slideable Categories Horizontal Row */}
      <div className="relative group">
        <div
          ref={scrollRef}
          className="flex overflow-x-auto gap-4 sm:gap-5 pb-3 pt-1 scrollbar-none snap-x snap-mandatory scroll-smooth"
        >
          {categories.map((cat) => (
            <Link
              key={cat.name}
              href={`/search?category=${encodeURIComponent(cat.name)}`}
              className="flex-shrink-0 w-32 sm:w-36 md:w-40 snap-start flex flex-col items-center group/card bg-white border border-[#EFE6DC] p-4 rounded-2xl shadow-2xs hover:border-[#E2D5C7] hover:shadow-md transition-all duration-300 cursor-pointer"
            >
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-stone-100 relative group-hover/card:scale-105 transition-transform duration-300 shadow-2xs">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-xs sm:text-sm font-bold text-[#3B3028] mt-3 text-center group-hover/card:text-[#C04A28] transition-colors leading-tight line-clamp-1">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
