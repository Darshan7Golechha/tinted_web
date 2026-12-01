import { describe, it, expect, vi } from "vitest";
import { RunGiftQuiz } from "./RunGiftQuiz";

describe("RunGiftQuiz", () => {
  it("should return curated products for valid quiz answers", async () => {
    const mockProducts = [
      {
        id: "prod-1",
        seller_id: "seller-1",
        title: "Test Handmade Gift",
        description: "A lovely test gift.",
        price: 1500,
        discounted_price: null,
        product_type: "direct" as const,
        category: "Hampers & Gift Boxes",
        occasion_tags: ["Birthday Gifts"],
        video_url: null,
        thumbnail_url: "/uploads/products/test.jpeg",
        delivery_estimate: "3-5 business days",
        shipping_cost: 0,
        moq: 1,
        gift_wrap_available: true,
        gift_wrap_price: 49,
        personalisation_instructions: null,
        accepts_branding: false,
        is_published: true,
        is_archived: false,
        is_corporate: false,
        corporate_category: null,
        created_at: new Date(),
        updated_at: new Date(),
        variants: [],
        images: []
      }
    ];

    const mockRepo = {
      createProduct: vi.fn(),
      updateProduct: vi.fn(),
      searchProducts: vi.fn().mockResolvedValue({ products: mockProducts, total: 1 }),
      getProductsBySeller: vi.fn(),
      getProductById: vi.fn(),
      setPublishStatus: vi.fn(),
      archiveProduct: vi.fn(),
      deleteProduct: vi.fn()
    };

    const useCase = new RunGiftQuiz(mockRepo);
    const result = await useCase.execute({
      recipient: "Partner",
      occasion: "Birthday",
      budget: "₹500–₹2000",
      preference: "Hampers & Crate Sets"
    });

    expect(result.products).toHaveLength(1);
    expect(result.products[0].title).toBe("Test Handmade Gift");
    expect(result.explanation).toBeTruthy();
  });
});
