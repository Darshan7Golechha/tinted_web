"use client";

import { useState } from "react";
import Image from "next/image";
import { Package2, ZoomIn, X, ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  images: string[];
  title: string;
}

export default function ProductGallery({ images, title }: Props) {
  const [active, setActive] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  if (images.length === 0) {
    return (
      <div className="aspect-square rounded-3xl bg-gray-100/80 border border-gray-200/60 flex items-center justify-center shadow-inner">
        <Package2 className="w-16 h-16 text-gray-300" />
      </div>
    );
  }

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollLeft = e.currentTarget.scrollLeft;
    const width = e.currentTarget.clientWidth;
    if (width > 0) {
      const index = Math.round(scrollLeft / width);
      setActive(index);
    }
  };

  const openLightbox = (index: number) => {
    setActive(index);
    setIsLightboxOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Mobile Swipeable Gallery */}
      <div className="block lg:hidden relative">
        <div 
          onScroll={handleScroll}
          className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none w-full aspect-square rounded-3xl bg-gray-50 border border-gray-200/70 shadow-sm relative group cursor-pointer"
          onClick={() => openLightbox(active)}
        >
          {images.map((url, i) => (
            <div key={i} className="snap-start w-full h-full shrink-0 relative aspect-square">
              <img
                src={url}
                alt={`${title} ${i + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
          <div className="absolute top-3 right-3 bg-black/50 text-white p-2 rounded-full backdrop-blur-xs">
            <ZoomIn className="w-4 h-4" />
          </div>
        </div>
        {/* Dot Indicators */}
        {images.length > 1 && (
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5 z-10">
            {images.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  active === i ? "w-4 bg-primary" : "w-1.5 bg-gray-300"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Desktop Main Image + Thumbnails */}
      <div className="hidden lg:block space-y-4">
        <div 
          className="relative aspect-square rounded-3xl overflow-hidden bg-gray-100 border border-gray-200/80 shadow-md group cursor-zoom-in"
          onClick={() => openLightbox(active)}
        >
          <Image
            src={images[active]}
            alt={title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            priority
          />
          <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-sm text-white px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-lg">
            <ZoomIn className="w-3.5 h-3.5" />
            <span>Click to enlarge</span>
          </div>
        </div>

        {images.length > 1 && (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {images.map((url, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                className={`
                  relative w-20 h-20 rounded-2xl overflow-hidden shrink-0 border-2 transition-all duration-200 shadow-xs
                  ${active === i ? "border-primary ring-2 ring-primary/20 scale-105" : "border-transparent opacity-70 hover:opacity-100 hover:border-gray-300"}
                `}
              >
                <Image src={url} alt={`${title} ${i + 1}`} fill className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {isLightboxOpen && (
        <div className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200">
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-6 right-6 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-colors z-20"
            aria-label="Close full view"
          >
            <X className="w-6 h-6" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActive((prev) => (prev === 0 ? images.length - 1 : prev - 1))}
                className="absolute left-6 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-colors z-20"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => setActive((prev) => (prev === images.length - 1 ? 0 : prev + 1))}
                className="absolute right-6 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-colors z-20"
                aria-label="Next image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div className="relative w-full max-w-4xl max-h-[85vh] aspect-square sm:aspect-4/3 flex items-center justify-center">
            <img
              src={images[active]}
              alt={`${title} enlarged ${active + 1}`}
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
            />
          </div>

          {images.length > 1 && (
            <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2 text-white/70 text-xs font-semibold">
              {active + 1} / {images.length}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
