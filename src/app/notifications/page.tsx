import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import NotificationsClient from "./NotificationsClient";

export const metadata = {
  title: "Notifications | Tinted",
  description: "Manage and view your notifications on Tinted.",
};

export default async function NotificationsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/notifications");
  }

  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <NotificationsClient currentUserId={user.id} />
      </div>
    </div>
  );
}
