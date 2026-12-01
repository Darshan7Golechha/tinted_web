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
    // 1. Interpret answers
    const result = await this.interpreter.interpretAnswers(answers);
    const sq = result.search_query;

    // Step 1: Category + Price filter
    const filters: any = {
      category: sq.category || undefined,
      minPrice: sq.min_price > 0 ? sq.min_price : undefined,
      maxPrice: sq.max_price < 100000 ? sq.max_price : undefined,
      sortBy: sq.sort_by || "newest",
    };

    let searchRes = await this.productRepository.searchProducts(undefined, filters, 1, 12);
    let products = searchRes.products;

    // Step 2: Relax category if no products found
    if (products.length === 0 && filters.category) {
      const relaxedCategoryFilters = { ...filters, category: undefined };
      searchRes = await this.productRepository.searchProducts(undefined, relaxedCategoryFilters, 1, 12);
      products = searchRes.products;
    }

    // Step 3: Complete fallback to all published products if budget has no matches
    if (products.length === 0) {
      searchRes = await this.productRepository.searchProducts(undefined, { sortBy: "newest" }, 1, 12);
      products = searchRes.products;
    }

    return {
      explanation: result.explanation,
      products,
      query_used: sq,
    };
  }
}
