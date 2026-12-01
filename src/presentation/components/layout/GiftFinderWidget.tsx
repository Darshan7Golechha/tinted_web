"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { PenTool, X, Sparkles } from "lucide-react";

export function GiftFinderWidget() {
  const router = useRouter();
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(true);

  useEffect(() => {
    const cleanPath = pathname ? pathname.replace(/\/$/, "") : "";
    if (cleanPath === "/custom-requests/new" || cleanPath.startsWith("/custom-requests/")) {
      setIsDismissed(true);
      setIsVisible(false);
      return;
    }

    const dismissed = sessionStorage.getItem("dismiss_custom_request_widget");
    if (!dismissed) {
      setIsDismissed(false);
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setIsDismissed(true);
    }
  }, [pathname]);

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsVisible(false);
    sessionStorage.setItem("dismiss_custom_request_widget", "true");
    setTimeout(() => {
      setIsDismissed(true);
    }, 300);
  };

  const handleCustomRequest = () => {
    router.push("/custom-requests/new");
  };

  const cleanPath = pathname ? pathname.replace(/\/$/, "") : "";
  if (isDismissed || cleanPath === "/custom-requests/new" || cleanPath.startsWith("/custom-requests/")) {
    return null;
  }

  return (
    <div
      onClick={handleCustomRequest}
      className={`fixed bottom-6 right-6 z-50 max-w-sm w-[90vw] bg-white/95 backdrop-blur-md border border-primary/20 rounded-2xl shadow-2xl p-5 cursor-pointer transform transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-primary/10 hover:border-primary/40 group ${
        isVisible
          ? "translate-y-0 opacity-100 scale-100 animate-slide-up"
          : "translate-y-10 opacity-0 scale-95 pointer-events-none"
      }`}
    >
      <div className="absolute -top-3 -left-3 bg-gradient-to-r from-primary to-purple-600 text-white p-2 rounded-xl shadow-lg">
        <Sparkles className="w-4 h-4" />
      </div>

      <button
        onClick={handleDismiss}
        className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-all z-10"
        aria-label="Dismiss custom request prompt"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      <div className="flex gap-4">
        <div className="p-3 bg-primary/10 text-primary rounded-xl self-start shrink-0 group-hover:bg-primary/20 transition-colors">
          <PenTool className="w-6 h-6 stroke-[1.5]" />
        </div>
        <div className="space-y-1.5 pr-4">
          <h4 className="font-bold text-sm text-gray-900 font-outfit">
            Need a Bespoke Handcraft?
          </h4>
          <p className="text-gray-500 text-xs leading-relaxed">
            Post a custom request to receive bids and tailored designs directly from master Indian artisans.
          </p>
          <div className="pt-1">
            <span className="inline-flex items-center text-xs font-bold text-primary group-hover:underline">
              Request a Custom Order
              <span className="ml-1 group-hover:translate-x-0.5 transition-transform">→</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
