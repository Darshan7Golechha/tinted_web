import { SupabaseClient } from "@supabase/supabase-js";

export interface LogSearchInput {
  query: string;
  userId?: string;
  resultCount: number;
  filtersApplied?: any;
}

export class LogSearch {
  constructor(private readonly supabase: SupabaseClient) {}

  async execute(input: LogSearchInput): Promise<void> {
    try {
      // Fire and forget: run insert without awaiting if we just want to spawn it,
      // or await it inside a try-catch so failures are caught.
      const { error } = await this.supabase
        .from("search_logs")
        .insert({
          query: input.query,
          user_id: input.userId || null,
          result_count: input.resultCount,
          filters_applied: input.filtersApplied || {},
        });
      
      if (error) {
        console.warn("[Search] Failed to insert log:", error.message);
      }
    } catch (err) {
      console.error("[Search] LogSearch execution error:", err);
    }
  }
}
