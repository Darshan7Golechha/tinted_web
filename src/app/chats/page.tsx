import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import ChatClient from "./ChatClient";

export const metadata = {
  title: "Inbox | Tinted",
  description: "Connect and message directly with buyers, sellers, and corporate partners on Tinted.",
};

export default async function ChatsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/chats");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, role")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <ChatClient
          currentUserId={profile.id}
          currentUserRole={profile.role}
          currentUserFullName={profile.full_name}
        />
      </div>
    </div>
  );
}
