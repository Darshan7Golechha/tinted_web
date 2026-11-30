import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Scale, AlertTriangle, User, Store, ShieldAlert, CheckCircle2 } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminDisputesPage() {
  const supabase = await createServerSupabaseClient();
  
  // Verify Admin authorization
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/admin/disputes");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/");

  // Fetch disputes with joined return request, order, buyer and seller details
  const { data: disputes, error } = await supabase
    .from("disputes")
    .select(`
      id,
      status,
      decision,
      resolution_amount,
      admin_notes,
      created_at,
      return_request_id,
      return_requests (
        id,
        reason,
        images,
        description,
        status,
        order_id,
        buyer_id,
        seller_id,
        buyer:profiles!return_requests_buyer_id_fkey(full_name, email),
        seller:profiles!return_requests_seller_id_fkey(full_name, email)
      )
    `)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch disputes:", error);
  }

  // Server Action to Resolve Dispute
  async function resolveDispute(formData: FormData) {
    "use server";
    const supabase = await createServerSupabaseClient();
    const disputeId = formData.get("disputeId") as string;
    const returnRequestId = formData.get("returnRequestId") as string;
    const decision = formData.get("decision") as string;
    const amountStr = formData.get("amount") as string;
    const adminNotes = formData.get("notes") as string;

    const amount = amountStr ? parseFloat(amountStr) : null;

    try {
      // 1. Update dispute record
      const { error: disputeErr } = await supabase
        .from("disputes")
        .update({
          status: "resolved",
          decision,
          resolution_amount: amount,
          admin_notes: adminNotes,
        })
        .eq("id", disputeId);

      if (disputeErr) throw disputeErr;

      // 2. Update Return Request status
      const { error: reqErr } = await supabase
        .from("return_requests")
        .update({
          status: "resolved",
          response: `Resolved by admin: ${decision}. Notes: ${adminNotes}`,
        })
        .eq("id", returnRequestId);

      if (reqErr) throw reqErr;

      // 3. Log admin audit event
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("admin_audit_logs").insert({
          admin_id: user.id,
          action_type: "dispute_resolved",
          target_id: disputeId,
          details: `Dispute ${disputeId} resolved as ${decision}. Notes: ${adminNotes}`,
        });
      }

      revalidatePath("/admin/disputes");
    } catch (err) {
      console.error("Failed to resolve dispute:", err);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-display text-gray-900 flex items-center gap-2">
          <Scale className="h-6 w-6 text-indigo-600" />
          Disputes Resolution Center
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Review and resolve escalated order return disputes between buyers and artisans.
        </p>
      </div>

      {!disputes || disputes.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed rounded-2xl">
          <Scale className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-gray-900">No disputes escalated</h3>
          <p className="text-xs text-gray-500 mt-1">Everything is running smoothly. Happy buyers and artisans!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {disputes.map((dispute: any) => {
            const req = dispute.return_requests;
            const isResolved = dispute.status === "resolved";

            return (
              <div 
                key={dispute.id} 
                className={`bg-white border rounded-2xl overflow-hidden shadow-sm transition-all duration-200 ${
                  isResolved ? "border-green-100 bg-green-50/5" : "border-amber-200 ring-1 ring-amber-100/50"
                }`}
              >
                {/* Header status bar */}
                <div className={`px-6 py-3 border-b flex justify-between items-center ${
                  isResolved ? "bg-green-50/20 border-green-50" : "bg-amber-50/20 border-amber-50"
                }`}>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                      isResolved ? "bg-green-100 text-green-800" : "bg-amber-150 text-amber-800 bg-amber-100"
                    }`}>
                      {dispute.status}
                    </span>
                    <span className="text-xxs text-gray-400 font-mono">Dispute ID: {dispute.id}</span>
                  </div>
                  <span className="text-xxs text-gray-400 font-mono" suppressHydrationWarning>
                    Escalated on: {new Date(dispute.created_at).toLocaleString()}
                  </span>
                </div>

                <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Col: Request details */}
                  <div className="lg:col-span-2 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Buyer */}
                      <div className="border border-gray-100 rounded-xl p-3 bg-gray-50/30 flex items-start gap-2.5">
                        <User className="h-4.5 w-4.5 text-indigo-500 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold text-gray-500 uppercase tracking-wider text-[9px]">Buyer</p>
                          <p className="font-semibold text-gray-900 mt-0.5">{req?.buyer?.full_name || "N/A"}</p>
                          <p className="text-gray-400 mt-0.5 font-medium">{req?.buyer?.email || "N/A"}</p>
                        </div>
                      </div>

                      {/* Seller */}
                      <div className="border border-gray-100 rounded-xl p-3 bg-gray-50/30 flex items-start gap-2.5">
                        <Store className="h-4.5 w-4.5 text-indigo-500 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold text-gray-500 uppercase tracking-wider text-[9px]">Artisan Seller</p>
                          <p className="font-semibold text-gray-900 mt-0.5">{req?.seller?.full_name || "N/A"}</p>
                          <p className="text-gray-400 mt-0.5 font-medium">{req?.seller?.email || "N/A"}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Return Reason & Description</h4>
                      <p className="text-xs font-semibold text-gray-800 capitalize">Reason: {req?.reason || "N/A"}</p>
                      <p className="text-xs text-gray-600 bg-gray-50 p-3 rounded-xl border leading-relaxed">
                        {req?.description || "No description provided."}
                      </p>
                    </div>

                    {/* Evidence photos */}
                    {req?.images && req.images.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Evidence Photos</h4>
                        <div className="flex flex-wrap gap-3">
                          {req.images.map((img: string, idx: number) => (
                            <a key={idx} href={img} target="_blank" rel="noopener noreferrer" className="relative h-20 w-20 border rounded-xl overflow-hidden hover:opacity-85 transition-opacity shrink-0">
                              <img src={img} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Col: Admin decision form */}
                  <div className="border-t lg:border-t-0 lg:border-l pt-6 lg:pt-0 lg:pl-8 space-y-4">
                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Dispute Resolution</h4>
                    
                    {isResolved ? (
                      <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-xl space-y-3">
                        <div className="flex items-center gap-1.5 font-bold text-xs">
                          <CheckCircle2 className="h-4.5 w-4.5 text-green-600" />
                          Resolved
                        </div>
                        <div className="text-xs space-y-1.5 leading-relaxed font-medium">
                          <p><strong>Decision:</strong> <span className="capitalize">{dispute.decision?.replace("_", " ")}</span></p>
                          {dispute.resolution_amount !== null && (
                            <p><strong>Refund Amount:</strong> ₹{dispute.resolution_amount}</p>
                          )}
                          <p className="text-green-700 italic"><strong>Admin Notes:</strong> {dispute.admin_notes || "N/A"}</p>
                        </div>
                      </div>
                    ) : (
                      <form action={resolveDispute} className="space-y-4">
                        <input type="hidden" name="disputeId" value={dispute.id} />
                        <input type="hidden" name="returnRequestId" value={req?.id} />

                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                            Resolution Action
                          </label>
                          <select 
                            name="decision"
                            required
                            className="w-full rounded-xl border border-gray-250 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                          >
                            <option value="full_refund">Full Refund to Buyer</option>
                            <option value="partial_refund">Partial Refund to Buyer</option>
                            <option value="no_refund">Reject Return / Release Payout to Seller</option>
                            <option value="warning">Warning to Seller (No Refund)</option>
                            <option value="suspension">Suspend Seller Account</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                            Refund Amount (INR, optional)
                          </label>
                          <input 
                            type="number" 
                            name="amount"
                            min="0"
                            placeholder="e.g. 500"
                            className="w-full rounded-xl border border-gray-250 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                            Admin Investigation Notes
                          </label>
                          <textarea 
                            name="notes"
                            required
                            rows={3}
                            placeholder="Document investigation and justification..."
                            className="w-full rounded-xl border border-gray-250 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                          />
                        </div>

                        <Button 
                          type="submit" 
                          size="sm" 
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-1.5"
                        >
                          <ShieldAlert className="h-4 w-4" />
                          Submit Resolution
                        </Button>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
