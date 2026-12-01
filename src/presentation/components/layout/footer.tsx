"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export function Footer() {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    explore: false,
    support: false,
    company: false,
    legal: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const sections = [
    {
      id: "explore",
      title: "Explore",
      links: [
        { label: "All Products", href: "/search" },
        { label: "Corporate Gifts", href: "/corporate" },
        { label: "Custom Requests", href: "/custom-requests/new" },
      ],
    },
    {
      id: "support",
      title: "Support",
      links: [
        { label: "Help & FAQ", href: "/faq" },
        { label: "Returns & Exchanges", href: "/returns" },
        { label: "Contact Us", href: "/contact" },
      ],
    },
    {
      id: "company",
      title: "Company",
      links: [
        { label: "Our Story", href: "/about" },
        { label: "Sustainability", href: "/impact" },
        { label: "Sell on Tinted", href: "/store" }, // Quietly placed here
      ],
    },
    {
      id: "legal",
      title: "Legal",
      links: [
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
      ],
    },
  ];

  return (
    <footer className="bg-gray-50 border-t py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Desktop View */}
        <div className="hidden md:grid md:grid-cols-4 gap-8">
          {sections.map((section) => (
            <div key={section.id}>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                {section.title}
              </h3>
              <ul className="mt-4 space-y-2">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-gray-500 hover:text-primary transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Mobile Accordion View */}
        <div className="md:hidden space-y-4">
          {sections.map((section) => {
            const isOpen = openSections[section.id];
            return (
              <div key={section.id} className="border-b border-gray-200 pb-4">
                <button
                  onClick={() => toggleSection(section.id)}
                  className="flex items-center justify-between w-full text-left"
                >
                  <span className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                    {section.title}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-gray-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  )}
                </button>
                <div
                  className={`mt-3 space-y-2 overflow-hidden transition-all duration-300 ${
                    isOpen ? "max-h-40 opacity-100" : "max-h-0 opacity-0 pointer-events-none"
                  }`}
                >
                  {section.links.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      className="block text-sm text-gray-500 hover:text-primary py-1"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Strip */}
        <div className="mt-12 border-t pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-400">
            © 2026 Tinted Marketplace. All rights reserved.
          </p>
          <div className="flex gap-6">
            <span className="text-xs font-medium text-gray-400">
              Made with ❤️ in India
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
