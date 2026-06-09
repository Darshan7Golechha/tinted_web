"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Loader2 } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

interface Props {
  sellerId: string;
  storeName: string;
  isAuthenticated: boolean;
  currentUserId?: string | null;
}

export default function MessageArtisanButton({
  sellerId,
  storeName,
  isAuthenticated,
  currentUserId,
}: Props) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // If the logged-in user is the seller themselves, hide the button
  if (currentUserId === sellerId) {
    return null;
  }

  const handleMessage = async () => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: sellerId,
          chatType: "direct",
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        alert(json.error || "Failed to start chat.");
        return;
      }

      const json = await res.json();
      const chat = json.data;
      router.push(`/chats?chatId=${chat.id}`);
    } catch (err) {
      console.error("Error starting chat:", err);
      alert("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleMessage}
      disabled={loading}
      className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm flex items-center gap-2 text-xs font-semibold px-4 py-2"
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <MessageSquare className="w-3.5 h-3.5" />
      )}
      Message Artisan
    </Button>
  );
}
