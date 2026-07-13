import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { kycDecrypt } from "@/lib/crypto";
import PayoutsClient from "./PayoutsClient";

export const metadata = {
  title: "Payout Operations — Tinted Admin",
  description: "Manage manual seller disbursements and general ledger balance sheets.",
};

export default async function AdminPayoutsPage() {
  const supabase = await createServerSupabaseClient();

  // Fetch computed seller balances
  const { data: balances } = await supabase
    .from("seller_balances")
    .select("*");

  // Fetch KYC details for bank details
  const { data: kycData } = await supabase
    .from("seller_kyc")
    .select("id, bank_ifsc, bank_account_name, bank_account_encrypted");

  // Combine and decrypt bank account numbers on the server side
  const processedBalances = (balances || []).map((balance: any) => {
    const kyc = kycData?.find((k) => k.id === balance.seller_id);
    let decryptedAccount = "Not Submitted";
    
    if (kyc?.bank_account_encrypted) {
      try {
        decryptedAccount = kycDecrypt(kyc.bank_account_encrypted);
      } catch (err) {
        console.error(`Failed to decrypt bank account for seller ${balance.seller_id}:`, err);
        decryptedAccount = "Decryption Failed";
      }
    }

    return {
      sellerId: balance.seller_id,
      storeName: balance.store_name || "N/A",
      sellerName: balance.seller_name || "Unknown Seller",
      totalEarned: (balance.total_earned_paise || 0) / 100,
      totalRefunded: (Math.abs(balance.total_refunded_paise || 0)) / 100,
      totalPaid: (Math.abs(balance.total_paid_paise || 0)) / 100,
      pendingPayout: (balance.pending_payout_paise || 0) / 100,
      bankIfsc: kyc?.bank_ifsc || "Not Submitted",
      bankAccountName: kyc?.bank_account_name || "Not Submitted",
      bankAccountNumber: decryptedAccount,
    };
  });

  // Fetch recent payout disbursements log
  const { data: recentPayouts } = await supabase
    .from("ledger_entries")
    .select(`
      created_at,
      amount_paise,
      description,
      profiles:seller_id (
        full_name
      )
    `)
    .eq("entry_type", "payout_disbursed")
    .order("created_at", { ascending: false })
    .limit(30);

  const formattedLogs = (recentPayouts || []).map((log: any) => ({
    createdAt: new Date(log.created_at),
    amount: (Math.abs(log.amount_paise || 0)) / 100,
    description: log.description,
    sellerName: log.profiles?.full_name || "Unknown Seller",
  }));

  return (
    <PayoutsClient 
      initialBalances={processedBalances} 
      recentLogs={formattedLogs} 
    />
  );
}
