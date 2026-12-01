"use client";

import { useState, useEffect, useRef } from "react";
import { Heart, Plus, Loader2, Check, FolderHeart, Lock, Globe } from "lucide-react";
import { createClient } from "@/infrastructure/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { Wishlist } from "@/domain/wishlist/entities/Wishlist";

interface WishlistHeartProps {
  productId: string;
  className?: string;
}

export function WishlistHeart({ productId, className = "" }: WishlistHeartProps) {
  const supabase = createClient();
  const [user, setUser] = useState<any>(null);
  const [wishlists, setWishlists] = useState<Wishlist[]>([]);
  const [savedInLists, setSavedInLists] = useState<string[]>([]); // Array of wishlist IDs containing this product
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  
  // New list creation inside dropdown
  const [newListName, setNewListName] = useState("");
  const [creating, setCreating] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchWishlistsAndStatus = async (currentUser: any) => {
    try {
      setLoading(true);
      // 1. Fetch user's wishlists
      const res = await fetch("/api/wishlists");
      if (!res.ok) return;
      const json = await res.json();
      const lists: Wishlist[] = json.data || [];
      setWishlists(lists);

      // 2. Fetch which wishlists contain this product
      const { data: savedItems, error } = await supabase
        .from("wishlist_items")
        .select("wishlist_id")
        .eq("product_id", productId);

      if (!error && savedItems) {
        setSavedInLists(savedItems.map((item: any) => item.wishlist_id));
      }
    } catch (err) {
      console.error("Error loading wishlist details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);
      if (currentUser) {
        fetchWishlistsAndStatus(currentUser);
      } else {
        setLoading(false);
      }
    };
    checkUser();

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [productId]);

  const handleHeartClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!user) {
      // Redirect to login if not authenticated
      window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    setIsOpen(!isOpen);
  };

  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleToggleWishlist = async (listId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (togglingId === listId) return;

    const isCurrentlySaved = savedInLists.includes(listId);
    setTogglingId(listId);

    try {
      if (isCurrentlySaved) {
        const res = await fetch(`/api/wishlists/${listId}/items?productId=${productId}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setSavedInLists((prev) => prev.filter((id) => id !== listId));
        }
      } else {
        const res = await fetch(`/api/wishlists/${listId}/items`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        if (res.ok) {
          setSavedInLists((prev) => [...prev, listId]);
        }
      }
    } catch (err) {
      console.error("Error toggling wishlist item:", err);
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!newListName.trim() || creating) return;

    try {
      setCreating(true);
      const res = await fetch("/api/wishlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newListName.trim() }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to create wishlist");
      }

      const newList: Wishlist = json.data;
      setWishlists((prev) => [...prev, newList]);
      setNewListName("");

      // Automatically add product to this newly created list
      const addRes = await fetch(`/api/wishlists/${newList.id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (addRes.ok) {
        setSavedInLists((prev) => [...prev, newList.id]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const isAnySaved = savedInLists.length > 0;

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        onClick={handleHeartClick}
        disabled={loading}
        className={`p-2 rounded-full bg-white/95 backdrop-blur-sm border shadow-sm hover:scale-105 active:scale-95 transition-all duration-200 flex items-center justify-center ${className}`}
        title="Add to Wishlist..."
      >
        <motion.div animate={isAnySaved ? { scale: [1, 1.25, 1] } : { scale: 1 }} transition={{ duration: 0.2 }}>
          <Heart
            className={`h-4 w-4 transition-colors duration-200 ${
              isAnySaved ? "fill-rose-500 text-rose-500" : "text-slate-400 hover:text-rose-500"
            }`}
          />
        </motion.div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-3 z-50 origin-top-right overflow-hidden space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Title */}
            <div className="px-4 pb-2 border-b border-slate-50">
              <span className="font-semibold text-slate-800 text-xs">Save to Wishlist</span>
            </div>

            {/* Wishlists Option List */}
            <div className="max-h-[180px] overflow-y-auto px-2 space-y-1">
              {wishlists.map((list) => {
                const isSaved = savedInLists.includes(list.id);
                return (
                  <button
                    key={list.id}
                    disabled={togglingId === list.id}
                    onClick={(e) => handleToggleWishlist(list.id, e)}
                    className="w-full px-3 py-2 flex items-center justify-between rounded-xl hover:bg-slate-50 text-left transition-colors duration-150 group disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FolderHeart className={`h-4 w-4 flex-shrink-0 ${isSaved ? "text-rose-500" : "text-slate-400"}`} />
                      <span className="text-xs font-medium text-slate-700 truncate">{list.name}</span>
                    </div>
                    
                    {/* Checkbox status indicator */}
                    <div
                      className={`h-4.5 w-4.5 rounded-md border flex items-center justify-center transition-all ${
                        isSaved
                          ? "bg-rose-500 border-rose-500 text-white"
                          : "border-slate-200 group-hover:border-slate-300 bg-white"
                      }`}
                    >
                      {togglingId === list.id ? (
                        <Loader2 className="h-3 w-3 animate-spin text-slate-400" />
                      ) : isSaved ? (
                        <Check className="h-3 w-3 stroke-[3]" />
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Create on the fly input */}
            <form onSubmit={handleCreateList} className="px-3 pt-2 border-t border-slate-50 flex gap-2">
              <input
                type="text"
                placeholder="Create new list..."
                required
                maxLength={50}
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                className="flex-grow px-2.5 py-1.5 border border-slate-100 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 focus:border-rose-500 bg-slate-50/50"
              />
              <button
                type="submit"
                disabled={creating || !newListName.trim()}
                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition-all border border-rose-100 flex items-center justify-center flex-shrink-0"
              >
                {creating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
