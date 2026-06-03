export interface QuizSearchQuery {
  occasion_tags: string[];
  category: string | null;
  min_price: number;
  max_price: number;
  tags: string[];
  sort_by: string; // e.g. "trending" | "rating" | "newest"
}

export interface QuizResult {
  search_query: QuizSearchQuery;
  explanation: string;
}
