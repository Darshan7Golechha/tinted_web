import { SupabaseClient } from "@supabase/supabase-js";
import { DisputeRepository } from "@/application/returns/use-cases/RespondToReturn";

export class SupabaseDisputeRepository implements DisputeRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async createDispute(returnRequestId: string): Promise<void> {
    const { error } = await this.supabase
      .from("disputes")
      .insert({
        return_request_id: returnRequestId,
        status: "open",
      });

    if (error) throw error;
  }
}
