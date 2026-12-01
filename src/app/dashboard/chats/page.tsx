import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import ChatClient from "@/app/chats/ChatClient";

export const metadata = {
  title: "Messages & Chats | Seller Dashboard",
};

export default async function DashboardChatsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/dashboard/chats");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "seller") {
    redirect("/");
  }

  return (
    <div className="h-full">
      <ChatClient
        currentUserId={user.id}
        currentUserRole={profile.role}
        currentUserFullName={profile.full_name || "Seller"}
      />
    </div>
  );
}
