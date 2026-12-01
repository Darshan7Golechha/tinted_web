"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export function FAQAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs = [
    {
      q: "What is the commission rate on Tinted?",
      a: "Tinted charges a flat 1% platform commission on all successful sales. There are no hidden listing fees, payment gateway charges, or fixed closing fees.",
    },
    {
      q: "When and how do I get paid?",
      a: "Payouts are processed weekly. All earnings from delivered orders are deposited directly into your bank account every Monday.",
    },
    {
      q: "What documents are required to start selling?",
      a: "You will need to upload your PAN card and Aadhaar card for KYC verification. If you are registered under GST, you can optionally provide your GSTIN for automated tax invoicing.",
    },
    {
      q: "Who handles shipping and logistics?",
      a: "You can either ship products yourself using your preferred courier partner, or utilize Tinted's integrated shipping network. Real-time shipping calculators are provided inside the seller dashboard.",
    },
    {
      q: "Can I sell custom or made-to-order products?",
      a: "Yes! Tinted supports custom-made items. You can set products as 'Made to Order', specify lead times, and message buyers directly in the inbox to finalize specific personalization requests.",
    },
    {
      q: "How does Tinted help recruit buyers?",
      a: "Tinted actively promotes the marketplace to gift seekers and corporate buyers. We offer curated gift guides, search filters, and automated corporate welcome kit tools to drive traffic to your store.",
    },
    {
      q: "Are there listing limits or subscription costs?",
      a: "No! Listing products is 100% free and unlimited. There are no monthly subscriptions. We only make money when you make a sale.",
    },
    {
      q: "How do customer returns work?",
      a: "Returns are subject to your store policy. You can choose to accept returns within a specified window or set products as non-returnable. Disputes are handled via the Tinted support portal.",
    },
  ];

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {faqs.map((faq, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={idx} className="border rounded-2xl bg-white overflow-hidden transition-all duration-350">
            <button
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex justify-between items-center w-full px-6 py-5 text-left text-sm md:text-base font-bold text-gray-900"
            >
              <span>{faq.q}</span>
              {isOpen ? (
                <ChevronUp className="h-5 w-5 text-primary shrink-0" />
              ) : (
                <ChevronDown className="h-5 w-5 text-gray-400 shrink-0" />
              )}
            </button>
            <div
              className={`transition-all duration-300 overflow-hidden ${
                isOpen ? "max-h-60 border-t" : "max-h-0 pointer-events-none"
              }`}
            >
              <div className="px-6 py-4 text-xs md:text-sm text-gray-500 leading-relaxed bg-stone-50/50">
                {faq.a}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
