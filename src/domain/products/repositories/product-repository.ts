import { Product, CreateProductInput, UpdateProductInput, ProductVariant, ProductImage } from "../entities/product";

export interface ProductRepository {
  createProduct(sellerId: string, data: CreateProductInput): Promise<Product>;
  updateProduct(sellerId: string, productId: string, data: UpdateProductInput): Promise<Product>;
  getProductById(productId: string): Promise<Product | null>;
  getProductsBySeller(sellerId: string): Promise<Product[]>;
  searchProducts(query?: string, filters?: any, page?: number, limit?: number): Promise<{ products: Product[], total: number; sellerRibbon?: any[] }>;
  setPublishStatus(sellerId: string, productId: string, isPublished: boolean): Promise<void>;
  archiveProduct(sellerId: string, productId: string): Promise<void>;
  deleteProduct(sellerId: string, productId: string): Promise<void>;
}
