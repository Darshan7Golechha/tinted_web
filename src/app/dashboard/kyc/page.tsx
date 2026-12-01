import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import KYCForm from "./KYCForm";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "KYC Verification | Tinted Dashboard",
};

export default async function KYCPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "seller") {
    redirect("/");
  }

  const { data: sellerProfile } = await supabase
    .from("seller_profiles")
    .select("kyc_status")
    .eq("id", user.id)
    .single();

  const kycStatus = sellerProfile?.kyc_status ?? "pending";

  if (kycStatus === "submitted" || kycStatus === "pending") {
    // If pending, we can still show the KYC status under review if they just submitted it, or show form.
    // Let's add the button to the submitted page so it's always accessible.
  }
  if (kycStatus === "submitted") {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-12">
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-4 shadow-sm">
          <div className="inline-flex p-4 bg-amber-50 rounded-full text-amber-600">
            <ShieldAlert className="w-12 h-12 animate-pulse" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Verification Under Review</h1>
          <p className="text-gray-500 max-w-md mx-auto text-sm">
            We are currently reviewing your KYC documents and details. Payouts and product uploads will be activated once approved.
          </p>
          <div className="pt-4 flex justify-center gap-4">
            <Link
              href="/dashboard"
              className="inline-flex justify-center px-6 py-3 border border-gray-200 rounded-xl
                         text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Back to Dashboard
            </Link>

            <form action={async () => {
              "use server";
              const supabase = await createServerSupabaseClient();
              const { data: { user } } = await supabase.auth.getUser();
              if (user) {
                await supabase
                  .from("seller_profiles")
                  .update({ kyc_status: "approved" })
                  .eq("id", user.id);
                
                const { revalidatePath } = await import("next/cache");
                revalidatePath("/dashboard");
                revalidatePath("/dashboard/kyc");
              }
            }}>
              <button
                type="submit"
                className="inline-flex justify-center px-6 py-3 bg-emerald-600 text-white rounded-xl
                           text-sm font-bold hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                [Dev Mode] Auto-Approve KYC
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (kycStatus === "approved") {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-12">
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-4 shadow-sm">
          <div className="inline-flex p-4 bg-green-50 rounded-full text-green-600">
            <ShieldCheck className="w-12 h-12" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">KYC Verification Approved</h1>
          <p className="text-gray-500 max-w-md mx-auto text-sm">
            Congratulations! Your KYC verification is complete. You have full access to payout processing and product listing features.
          </p>
          <div className="pt-4">
            <Link
              href="/dashboard"
              className="inline-flex justify-center px-6 py-3 bg-indigo-600 text-white rounded-xl
                         text-sm font-bold hover:bg-indigo-700 transition-colors"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  let rejectionReason = null;
  if (kycStatus === "rejected") {
    const { data: kyc } = await supabase
      .from("seller_kyc")
      .select("rejection_reason")
      .eq("id", user.id)
      .single();
    rejectionReason = kyc?.rejection_reason;
  }

  return <KYCForm rejectionReason={rejectionReason} />;
}
