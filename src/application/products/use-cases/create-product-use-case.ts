import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { CreateProductInput, CreateProductInputSchema, Product } from "@/domain/products/entities/product";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";
import sanitizeHtml from "sanitize-html";

export class CreateProductUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(sellerId: string, kycStatus: string | null, data: CreateProductInput): Promise<Product> {
    // 1. Check KYC Status
    if (kycStatus !== "approved") {
      throw new ForbiddenError("You must complete KYC verification before creating products.");
    }

    // 2. Validate input
    const parsedData = CreateProductInputSchema.safeParse(data);
    if (!parsedData.success) {
      throw new ValidationError("Invalid product data", parsedData.error.flatten().fieldErrors);
    }

    const validatedData = parsedData.data;

    // 3. Sanitize HTML description
    validatedData.description = sanitizeHtml(validatedData.description, {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat(['h1', 'h2']),
      allowedAttributes: {} // strip all attributes
    });

    // 4. Create product
    return this.productRepository.createProduct(sellerId, validatedData);
  }
}
