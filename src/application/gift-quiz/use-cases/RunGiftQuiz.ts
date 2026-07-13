import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { Product } from "@/domain/products/entities/product";
import { QuizAnswers } from "@/domain/gift-quiz/entities/QuizAnswers";
import { QuizSearchQuery } from "@/domain/gift-quiz/entities/QuizResult";
import { QuizInterpretationService } from "@/domain/gift-quiz/services/QuizInterpretationService";

export class RunGiftQuiz {
  private interpreter = new QuizInterpretationService();

  constructor(private readonly productRepository: ProductRepository) {}

  async execute(answers: QuizAnswers): Promise<{
    explanation: string;
    products: Product[];
    query_used: QuizSearchQuery;
  }> {
    // 1. Interpret answers using Gemini or Fallback
    const result = await this.interpreter.interpretAnswers(answers);
    const sq = result.search_query;

    // Combine occasion tags and preference/tags
    const tagsToFilter = [...(sq.occasion_tags || []), ...(sq.tags || [])];
    const filters: any = {
      category: sq.category || undefined,
      occasion_tags: tagsToFilter.length > 0 ? tagsToFilter : undefined,
      minPrice: sq.min_price,
      maxPrice: sq.max_price,
      sortBy: sq.sort_by,
    };

    // 2. Attempt Step 1: Strict matching
    let searchRes = await this.productRepository.searchProducts(undefined, filters, 1, 10);
    let products = searchRes.products;

    // 3. Fallback Step 2: Relax category if no products found and category was defined
    if (products.length === 0 && filters.category) {
      const relaxedFilters = { ...filters, category: undefined };
      searchRes = await this.productRepository.searchProducts(undefined, relaxedFilters, 1, 10);
      products = searchRes.products;
    }

    // 4. Fallback Step 3: Relax occasion tags if still no products found
    if (products.length === 0 && filters.occasion_tags) {
      const relaxedFilters = { ...filters, category: undefined, occasion_tags: undefined };
      searchRes = await this.productRepository.searchProducts(undefined, relaxedFilters, 1, 10);
      products = searchRes.products;
    }

    // 5. Fallback Step 4: Complete budget fallback if still no products
    if (products.length === 0) {
      const budgetFilters = { minPrice: sq.min_price, maxPrice: sq.max_price };
      searchRes = await this.productRepository.searchProducts(undefined, budgetFilters, 1, 10);
      products = searchRes.products;
    }

    return {
      explanation: result.explanation,
      products,
      query_used: sq,
    };
  }
}
