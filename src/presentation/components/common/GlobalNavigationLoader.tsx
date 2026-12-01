"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { GiftLoader } from "@/presentation/components/common/gift-loader";
import { AnimatePresence, motion } from "framer-motion";

export function GlobalNavigationLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = useState(false);
  const [navText, setNavText] = useState("Unwrapping...");
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);

  // Reset navigation loader when URL changes
  useEffect(() => {
    setIsNavigating(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [pathname, searchParams]);

  // Global link click handler for instant visual feedback on traversal
  useEffect(() => {
    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");

      if (anchor && anchor.href) {
        try {
          const url = new URL(anchor.href, window.location.href);
          const isInternal = url.origin === window.location.origin;
          const isDifferentPage =
            url.pathname !== window.location.pathname ||
            url.search !== window.location.search;

          if (
            isInternal &&
            isDifferentPage &&
            !anchor.hasAttribute("download") &&
            anchor.target !== "_blank"
          ) {
            // Customize loading text according to target route
            if (url.pathname === "/" || url.pathname === "") {
              setNavText("Unwrapping Tinted Homepage...");
            } else if (url.pathname.startsWith("/products/")) {
              setNavText("Unwrapping Handmade Gift...");
            } else if (url.pathname.startsWith("/cart")) {
              setNavText("Unwrapping your cart...");
            } else if (url.pathname.startsWith("/checkout")) {
              setNavText("Preparing checkout...");
            } else if (url.pathname.startsWith("/shop/")) {
              setNavText("Opening artisan storefront...");
            } else if (url.pathname.startsWith("/corporate")) {
              setNavText("Loading corporate collection...");
            } else if (url.pathname.startsWith("/wishlist")) {
              setNavText("Unwrapping saved gifts...");
            } else if (url.pathname.startsWith("/orders")) {
              setNavText("Retrieving your orders...");
            } else {
              setNavText("Unwrapping experience...");
            }

            setIsNavigating(true);

            if (timerRef.current) clearTimeout(timerRef.current);
            // Safety fallback timeout in case route loading completes very fast or fails
            timerRef.current = setTimeout(() => {
              setIsNavigating(false);
            }, 5000);
          }
        } catch {
          // Ignore invalid URLs
        }
      }
    };

    // Custom window events for programmatic navigation
    const handleNavStart = (e: Event) => {
      const customEvt = e as CustomEvent<{ text?: string }>;
      setNavText(customEvt.detail?.text || "Unwrapping...");
      setIsNavigating(true);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setIsNavigating(false);
      }, 5000);
    };

    const handleNavEnd = () => {
      setIsNavigating(false);
      if (timerRef.current) clearTimeout(timerRef.current);
    };

    document.addEventListener("click", handleAnchorClick, { capture: true });
    window.addEventListener("tinted:nav-start", handleNavStart);
    window.addEventListener("tinted:nav-end", handleNavEnd);

    return () => {
      document.removeEventListener("click", handleAnchorClick, { capture: true });
      window.removeEventListener("tinted:nav-start", handleNavStart);
      window.removeEventListener("tinted:nav-end", handleNavEnd);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <>
      {/* Top High-Visibility Navigation Progress Bar */}
      <AnimatePresence>
        {isNavigating && (
          <motion.div
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: 0.7, opacity: 1 }}
            exit={{ scaleX: 1, opacity: 0 }}
            transition={{ duration: 2, ease: "easeOut" }}
            className="fixed top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#C04A28] via-amber-500 to-indigo-600 z-[100000] origin-left pointer-events-none shadow-sm"
          />
        )}
      </AnimatePresence>

      {/* Non-blocking Full-Screen Loading Overlay */}
      <AnimatePresence>
        {isNavigating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[99999] pointer-events-none flex items-center justify-center bg-black/10 backdrop-blur-[1px]"
          >
            <div className="pointer-events-auto shadow-2xl rounded-3xl overflow-hidden">
              <GiftLoader size="fullScreen" text={navText} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default GlobalNavigationLoader;
