"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Package2 } from "lucide-react";

interface Product {
  id: string;
  title: string;
  price: number;
  discounted_price?: number | null;
  thumbnail_url?: string | null;
  category: string;
}

interface Props {
  products: Product[];
  seller: { id: string; store_name: string };
  specialisationTags: string[];
  bio?: string | null;
  city?: string | null;
  state?: string | null;
  avgResponseHours?: number | null;
  responseRate?: number | null;
  fulfilmentRate?: number | null;
  memberSince: number;
  isVerifiedActive: boolean;
  isBulkReady: boolean;
  hasCatalogs?: boolean;
  children: React.ReactNode; // catalog tab content — passed from server
}

export default function StorefrontTabs({
  products,
  seller,
  specialisationTags,
  bio,
  city,
  state,
  avgResponseHours,
  responseRate,
  fulfilmentRate,
  memberSince,
  isVerifiedActive,
  isBulkReady,
  hasCatalogs = false,
  children,
}: Props) {
  const [active, setActive] = useState<string>("Products");

  const tabs = hasCatalogs ? ["Products", "About", "Catalog"] : ["Products", "About"];

  return (
    <div className="pb-12">
      {/* Tab bar */}
      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActive(tab)}
            className={`
              px-4 py-2.5 text-sm font-medium border-b-2 transition-colors
              ${active === tab
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-gray-500 hover:text-gray-700"}
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Products tab */}
      {active === "Products" && (
        <div>
          {products.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Package2 className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">No products listed yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((p) => {
                const hasDiscount =
                  p.discounted_price != null && p.discounted_price < p.price;
                const discountPct = hasDiscount
                  ? Math.round(((p.price - p.discounted_price!) / p.price) * 100)
                  : 0;

                return (
                  <Link
                    key={p.id}
                    href={`/products/${p.id}`}
                    className="group bg-white rounded-xl border border-gray-200 overflow-hidden
                               hover:shadow-md transition-shadow"
                  >
                    <div className="relative aspect-square bg-gray-100">
                      {p.thumbnail_url ? (
                        <Image
                          src={p.thumbnail_url}
                          alt={p.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package2 className="w-8 h-8 text-gray-300" />
                        </div>
                      )}
                      {hasDiscount && (
                        <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px]
                                         font-bold px-1.5 py-0.5 rounded">
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="text-sm font-medium text-gray-900 line-clamp-2 leading-snug">
                        {p.title}
                      </p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold text-gray-900">
                          ₹{hasDiscount ? p.discounted_price : p.price}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-gray-400 line-through">₹{p.price}</span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* About tab */}
      {active === "About" && (
        <div className="max-w-2xl space-y-6">
          {bio && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">About this store</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">{bio}</p>
            </div>
          )}

          {specialisationTags.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Specialisations</h3>
              <div className="flex flex-wrap gap-2">
                {specialisationTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-medium rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Store details</h3>
            <dl className="space-y-2 text-sm">
              {(city || state) && (
                <div className="flex gap-2">
                  <dt className="text-gray-400 w-36 shrink-0">Location</dt>
                  <dd className="text-gray-700">{[city, state].filter(Boolean).join(", ")}</dd>
                </div>
              )}
              <div className="flex gap-2">
                <dt className="text-gray-400 w-36 shrink-0">Member since</dt>
                <dd className="text-gray-700">{memberSince}</dd>
              </div>
              {responseRate != null && (
                <div className="flex gap-2">
                  <dt className="text-gray-400 w-36 shrink-0">Response rate</dt>
                  <dd className="text-gray-700">{responseRate}% within 24h</dd>
                </div>
              )}
              {avgResponseHours != null && (
                <div className="flex gap-2">
                  <dt className="text-gray-400 w-36 shrink-0">Avg. response</dt>
                  <dd className="text-gray-700">
                    {avgResponseHours < 1
                      ? "Under 1 hour"
                      : `${Math.round(avgResponseHours)} hours`}
                  </dd>
                </div>
              )}
              {fulfilmentRate != null && (
                <div className="flex gap-2">
                  <dt className="text-gray-400 w-36 shrink-0">Fulfilment rate</dt>
                  <dd className="text-gray-700">{fulfilmentRate}% on time</dd>
                </div>
              )}
              {isVerifiedActive && (
                <div className="flex gap-2">
                  <dt className="text-gray-400 w-36 shrink-0">Verification</dt>
                  <dd className="text-indigo-700 font-medium">Tinted Verified Seller</dd>
                </div>
              )}
              {isBulkReady && (
                <div className="flex gap-2">
                  <dt className="text-gray-400 w-36 shrink-0">Bulk orders</dt>
                  <dd className="text-green-700 font-medium">Accepted</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      {/* Catalog tab — content from server */}
      {active === "Catalog" && <div>{children}</div>}
    </div>
  );
}
