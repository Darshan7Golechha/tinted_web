"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  Package2, 
  MapPin, 
  Calendar, 
  Clock, 
  ShieldCheck, 
  BadgeCheck, 
  Sparkles,
  ArrowRight,
  BookOpen,
  Quote
} from "lucide-react";
import { WishlistHeart } from "@/presentation/components/product/WishlistHeart";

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
  seller: {
    store_name: string;
    bio?: string | null;
    city?: string | null;
    state?: string | null;
  };
  specialisationTags?: string[];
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
  children?: React.ReactNode;
}

export default function StorefrontTabs({
  products,
  seller,
  specialisationTags = [],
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

  const tabs = [
    { name: "Products", count: products.length },
    { name: "About", count: null },
    { name: "Catalog", count: hasCatalogs ? "PDF" : null },
  ];

  return (
    <div className="pb-16 space-y-8">
      {/* Pill Tab Bar */}
      <div className="flex gap-2 border-b border-gray-200 pb-3 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = active === tab.name;
          return (
            <button
              key={tab.name}
              onClick={() => setActive(tab.name)}
              className={`
                flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition-all whitespace-nowrap
                ${isActive
                  ? "bg-primary text-white shadow-md shadow-primary/20"
                  : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200/80"}
              `}
            >
              <span>{tab.name}</span>
              {tab.count !== null && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isActive ? "bg-white/20 text-white" : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 1. Products Tab */}
      {active === "Products" && (
        <div>
          {products.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-12 text-center max-w-md mx-auto my-6 space-y-4 shadow-2xs">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mx-auto">
                <Package2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-gray-900">No Listings Available Yet</h3>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">
                  This artisan studio is currently preparing new handcrafted items.
                </p>
              </div>
              <Link
                href="/custom-requests/new"
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Request Custom Creation
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {products.map((p) => {
                const hasDiscount = p.discounted_price != null && p.discounted_price < p.price;
                const discountPct = hasDiscount
                  ? Math.round(((p.price - p.discounted_price!) / p.price) * 100)
                  : 0;

                return (
                  <div
                    key={p.id}
                    className="group bg-white rounded-2xl border border-gray-200/80 overflow-hidden hover:border-indigo-400 hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
                  >
                    <div>
                      {/* Image container */}
                      <Link href={`/products/${p.id}`} className="relative aspect-[4/5] bg-gray-100 overflow-hidden block">
                        {p.thumbnail_url ? (
                          <Image
                            src={p.thumbnail_url}
                            alt={p.title}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-stone-100">
                            <Package2 className="w-10 h-10 text-stone-300" />
                          </div>
                        )}
                        {hasDiscount && (
                          <span className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-xs">
                            -{discountPct}% OFF
                          </span>
                        )}
                      </Link>

                      {/* Content details */}
                      <div className="p-4 space-y-2">
                        <div className="flex justify-between items-start gap-1">
                          <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded">
                            {p.category}
                          </span>
                          <WishlistHeart productId={p.id} className="p-1 border-stone-100 flex-shrink-0" />
                        </div>

                        <Link href={`/products/${p.id}`}>
                          <h4 className="text-sm font-bold text-gray-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug">
                            {p.title}
                          </h4>
                        </Link>
                      </div>
                    </div>

                    {/* Pricing */}
                    <div className="px-4 pb-4 pt-1 flex items-baseline justify-between border-t border-gray-100 mt-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-base font-extrabold text-gray-900">
                          ₹{hasDiscount ? p.discounted_price : p.price}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-gray-400 line-through font-medium">₹{p.price}</span>
                        )}
                      </div>
                      <Link
                        href={`/products/${p.id}`}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                      >
                        <span>View</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. About Tab */}
      {active === "About" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Bio Story Box (2 Cols) */}
          <div className="md:col-span-2 space-y-6">
            {bio ? (
              <div className="bg-gradient-to-br from-indigo-50/60 via-white to-purple-50/40 border border-indigo-100 rounded-3xl p-6 shadow-xs relative">
                <Quote className="w-8 h-8 text-indigo-200 absolute top-4 right-4" />
                <h3 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span>About {seller.store_name}</span>
                </h3>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap font-medium">
                  {bio}
                </p>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-3xl p-6 text-gray-500 text-sm italic">
                No bio story added yet by this artisan.
              </div>
            )}

            {specialisationTags.length > 0 && (
              <div className="bg-white border border-gray-200/80 rounded-3xl p-6 space-y-3">
                <h3 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest">Craft Specialisations</h3>
                <div className="flex flex-wrap gap-2">
                  {specialisationTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3.5 py-1.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold rounded-xl"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Store Details Card (1 Col) */}
          <div className="bg-white border border-gray-200/80 rounded-3xl p-6 space-y-6 shadow-xs h-fit">
            <h3 className="text-sm font-bold text-gray-900 border-b pb-3">Studio Metrics</h3>
            <div className="space-y-4 text-xs font-medium text-gray-700">
              {(city || state) && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-indigo-500" />
                    Location
                  </span>
                  <span className="font-bold text-gray-900">{[city, state].filter(Boolean).join(", ")}</span>
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-indigo-500" />
                  Member Since
                </span>
                <span className="font-bold text-gray-900">{memberSince}</span>
              </div>

              {responseRate != null && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    Response Rate
                  </span>
                  <span className="font-bold text-emerald-700">{responseRate}%</span>
                </div>
              )}

              {avgResponseHours != null && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-indigo-500" />
                    Avg Response
                  </span>
                  <span className="font-bold text-gray-900">
                    {avgResponseHours < 1 ? "< 1 hour" : `${Math.round(avgResponseHours)} hours`}
                  </span>
                </div>
              )}

              {isVerifiedActive && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4 text-indigo-600" />
                    Status
                  </span>
                  <span className="font-bold text-indigo-600">Verified Artisan</span>
                </div>
              )}

              {isBulkReady && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <Package2 className="w-4 h-4 text-emerald-600" />
                    Bulk Orders
                  </span>
                  <span className="font-bold text-emerald-700">Accepted</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Catalog Tab */}
      {active === "Catalog" && <div>{children}</div>}
    </div>
  );
}
