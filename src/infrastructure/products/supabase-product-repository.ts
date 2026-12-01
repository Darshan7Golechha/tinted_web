import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { ProductRepository } from "@/domain/products/repositories/product-repository";
import { CreateProductInput, UpdateProductInput, Product, ProductImage, ProductVariant } from "@/domain/products/entities/product";

export class SupabaseProductRepository implements ProductRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  private mapToDomain(dbProduct: any): Product {
    return {
      id: dbProduct.id,
      seller_id: dbProduct.seller_id,
      title: dbProduct.title,
      description: dbProduct.description,
      price: dbProduct.price,
      discounted_price: dbProduct.discounted_price,
      product_type: dbProduct.product_type,
      category: dbProduct.category,
      occasion_tags: dbProduct.occasion_tags || [],
      video_url: dbProduct.video_url,
      thumbnail_url: dbProduct.thumbnail_url,
      delivery_estimate: dbProduct.delivery_estimate,
      shipping_cost: dbProduct.shipping_cost,
      moq: dbProduct.moq,
      gift_wrap_available: dbProduct.gift_wrap_available,
      gift_wrap_price: dbProduct.gift_wrap_price,
      personalisation_instructions: dbProduct.personalisation_instructions,
      accepts_branding: dbProduct.accepts_branding,
      accepts_bulk_orders: dbProduct.accepts_bulk_orders ?? false,
      min_bulk_quantity: dbProduct.min_bulk_quantity ?? 10,
      bulk_pricing_note: dbProduct.bulk_pricing_note || null,
      production_lead_time_days: dbProduct.production_lead_time_days ?? 7,
      is_published: dbProduct.is_published,
      is_archived: dbProduct.is_archived,
      is_corporate: dbProduct.is_corporate,
      corporate_category: dbProduct.corporate_category,
      created_at: new Date(dbProduct.created_at),
      updated_at: new Date(dbProduct.updated_at),
      variants: dbProduct.product_variants || [],
      images: dbProduct.product_images || [],
    };
  }

  async createProduct(sellerId: string, data: CreateProductInput): Promise<Product> {
    const { variants, images, ...productData } = data;

    // Supabase JS doesn't support generic multi-table transactions easily without an RPC.
    // However, if RLS allows, we can do sequential inserts. A failure leaves dangling records, 
    // but the product is not published so it's a draft.
    
    // 1. Insert Product
    const { data: newProduct, error: productError } = await this.supabase
      .from("products")
      .insert({
        ...productData,
        seller_id: sellerId,
        thumbnail_url: images && images.length > 0 ? images[0].image_url : null
      })
      .select()
      .single();

    if (productError || !newProduct) {
      throw new Error(`Failed to create product: ${productError?.message}`);
    }

    // 2. Insert Images
    if (images && images.length > 0) {
      const imageInserts = images.map((img: ProductImage) => ({
        product_id: newProduct.id,
        image_url: img.image_url,
        sort_order: img.sort_order
      }));
      const { error: imageError } = await this.supabase.from("product_images").insert(imageInserts);
      if (imageError) console.error("Failed to insert images", imageError);
    }

    // 3. Insert Variants
    if (variants && variants.length > 0) {
      const variantInserts = variants.map((v: ProductVariant) => ({
        product_id: newProduct.id,
        variant_type: v.variant_type,
        variant_name: v.variant_name,
        price_modifier: v.price_modifier,
        stock_status: v.stock_status,
        sort_order: v.sort_order
      }));
      const { error: variantError } = await this.supabase.from("product_variants").insert(variantInserts);
      if (variantError) console.error("Failed to insert variants", variantError);
    }

    return this.getProductById(newProduct.id) as Promise<Product>;
  }

  async updateProduct(sellerId: string, productId: string, data: UpdateProductInput): Promise<Product> {
    const { id, variants, images, ...productData } = data;

    // 1. Update Core Product
    if (Object.keys(productData).length > 0) {
      const { error } = await this.supabase
        .from("products")
        .update({
          ...productData,
          updated_at: new Date().toISOString()
        })
        .eq("id", productId)
        .eq("seller_id", sellerId);
        
      if (error) throw new Error(`Failed to update product: ${error.message}`);
    }

    // 2. Update Images (simplified: delete all and reinsert)
    if (images !== undefined) {
      await this.supabase.from("product_images").delete().eq("product_id", productId);
      if (images.length > 0) {
        const imageInserts = images.map((img: ProductImage) => ({
          product_id: productId,
          image_url: img.image_url,
          sort_order: img.sort_order
        }));
        await this.supabase.from("product_images").insert(imageInserts);
        
        // Update thumbnail to first image
        await this.supabase.from("products").update({ thumbnail_url: images[0].image_url }).eq("id", productId);
      } else {
        await this.supabase.from("products").update({ thumbnail_url: null }).eq("id", productId);
      }
    }

    // 3. Update Variants (simplified: delete all and reinsert)
    // Note: For a real production app with active orders, soft deleting or syncing by ID is safer.
    if (variants !== undefined) {
      await this.supabase.from("product_variants").delete().eq("product_id", productId);
      if (variants.length > 0) {
        const variantInserts = variants.map((v: ProductVariant) => ({
          product_id: productId,
          variant_type: v.variant_type,
          variant_name: v.variant_name,
          price_modifier: v.price_modifier,
          stock_status: v.stock_status,
          sort_order: v.sort_order
        }));
        await this.supabase.from("product_variants").insert(variantInserts);
      }
    }

    const updatedProduct = await this.getProductById(productId);
    if (!updatedProduct) throw new Error("Failed to fetch updated product");
    return updatedProduct;
  }

  async searchProducts(query?: string, filters?: any, page: number = 1, limit: number = 20): Promise<{ products: Product[], total: number; sellerRibbon?: any[] }> {
    let supabaseQuery = this.supabase
      .from("products")
      .select(`
        *,
        product_variants (*),
        product_images (*),
        seller_profiles!inner (
          is_verified,
          city,
          state,
          is_bulk_ready,
          store_name,
          store_slug
        )
      `, { count: "exact" })
      .eq("is_published", true)
      .eq("is_archived", false);

    // Text search
    if (query && query.trim().length > 0) {
      // Use postgres FTS column fts_vector
      supabaseQuery = supabaseQuery.textSearch("fts_vector", query.trim(), {
        config: "english",
        type: "plain",
      });
    }

    // Category filter
    if (filters?.category) {
      supabaseQuery = supabaseQuery.eq("category", filters.category);
    }

    // Occasion tags filter
    if (filters?.occasion_tags && filters.occasion_tags.length > 0) {
      supabaseQuery = supabaseQuery.contains("occasion_tags", filters.occasion_tags);
    }

    // Price range
    if (filters?.minPrice) {
      supabaseQuery = supabaseQuery.gte("price", filters.minPrice);
    }
    if (filters?.maxPrice) {
      supabaseQuery = supabaseQuery.lte("price", filters.maxPrice);
    }

    // Product type
    if (filters?.productType) {
      supabaseQuery = supabaseQuery.eq("product_type", filters.productType);
    }

    // City
    if (filters?.city && filters.city.trim().length > 0) {
      supabaseQuery = supabaseQuery.ilike("seller_profiles.city", `%${filters.city.trim()}%`);
    }

    // Seller type
    if (filters?.sellerType === "verified") {
      supabaseQuery = supabaseQuery.eq("seller_profiles.is_verified", true);
    } else if (filters?.sellerType === "bulk_ready") {
      supabaseQuery = supabaseQuery.eq("seller_profiles.is_bulk_ready", true);
    }

    // Corporate filters
    if (filters?.is_corporate !== undefined) {
      supabaseQuery = supabaseQuery.eq("is_corporate", filters.is_corporate);
    } else {
      supabaseQuery = supabaseQuery.eq("is_corporate", false);
    }
    if (filters?.corporate_category) {
      supabaseQuery = supabaseQuery.eq("corporate_category", filters.corporate_category);
    }
    if (filters?.accepts_branding !== undefined) {
      supabaseQuery = supabaseQuery.eq("accepts_branding", filters.accepts_branding);
    }
    if (filters?.is_bulk_ready !== undefined) {
      supabaseQuery = supabaseQuery.eq("seller_profiles.is_bulk_ready", filters.is_bulk_ready);
    }

    // Sorting
    const sort = filters?.sortBy || "relevance";
    if (sort === "price_asc") {
      supabaseQuery = supabaseQuery.order("price", { ascending: true });
    } else if (sort === "price_desc") {
      supabaseQuery = supabaseQuery.order("price", { ascending: false });
    } else if (sort === "newest") {
      supabaseQuery = supabaseQuery.order("created_at", { ascending: false });
    } else if (sort === "popular") {
      supabaseQuery = supabaseQuery.order("created_at", { ascending: false });
    } else {
      // Relevance / default ranking
      if (query && query.trim().length > 0) {
        // Text relevance sort order is default from postgres fts
        supabaseQuery = supabaseQuery.order("created_at", { ascending: false });
      } else {
        supabaseQuery = supabaseQuery.order("created_at", { ascending: false });
      }
    }

    // Pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    supabaseQuery = supabaseQuery.range(from, to);

    const { data, error, count } = await supabaseQuery;

    if (error) throw new Error(`Search failed: ${error.message}`);

    // Populate seller ribbon on page 1
    let sellerRibbon: any[] = [];
    if (page === 1 && query && query.trim().length > 0) {
      const { data: sellers } = await this.supabase
        .from("seller_profiles")
        .select(`
          id,
          store_name,
          store_slug,
          city,
          state,
          is_verified
        `)
        .ilike("store_name", `%${query.trim()}%`)
        .limit(5);

      if (sellers && sellers.length > 0) {
        const sellerIds = sellers.map(s => s.id);
        const { data: profiles } = await this.supabase
          .from("profiles")
          .select("id, avatar_url")
          .in("id", sellerIds);

        sellerRibbon = sellers.map(s => {
          const prof = profiles?.find(p => p.id === s.id);
          return {
            id: s.id,
            store_name: s.store_name,
            store_slug: s.store_slug || "",
            avatar_url: prof?.avatar_url || undefined,
            city: s.city,
            state: s.state,
            is_verified: s.is_verified,
            rating: 4.8, // Mocked rating for initial display
            review_count: 12 // Mocked count for initial display
          };
        });
      }
    }

    return {
      products: (data || []).map(p => this.mapToDomain(p)),
      total: count || 0,
      sellerRibbon
    };
  }

  async getProductsBySeller(sellerId: string): Promise<Product[]> {
    const { data, error } = await this.supabase
      .from("products")
      .select(`
        *,
        product_variants (*),
        product_images (*)
      `)
      .eq("seller_id", sellerId)
      .eq("is_archived", false)
      .order("created_at", { ascending: false });

    if (error) throw new Error(`Failed to fetch products: ${error.message}`);

    return (data || []).map(p => this.mapToDomain(p));
  }

  async getProductById(productId: string): Promise<Product | null> {
    const { data, error } = await this.supabase
      .from("products")
      .select(`
        *,
        product_variants (*),
        product_images (*)
      `)
      .eq("id", productId)
      .single();

    if (error || !data) return null;

    // Ensure images and variants are sorted
    if (data.product_images) {
      data.product_images.sort((a: any, b: any) => a.sort_order - b.sort_order);
    }
    if (data.product_variants) {
      data.product_variants.sort((a: any, b: any) => a.sort_order - b.sort_order);
    }

    return this.mapToDomain(data);
  }

  async setPublishStatus(sellerId: string, productId: string, isPublished: boolean): Promise<void> {
    const { error } = await this.supabase
      .from("products")
      .update({ is_published: isPublished })
      .eq("id", productId)
      .eq("seller_id", sellerId);

    if (error) throw new Error(`Failed to change publish status: ${error.message}`);
  }

  async archiveProduct(sellerId: string, productId: string): Promise<void> {
    const { error } = await this.supabase
      .from("products")
      .update({ is_archived: true })
      .eq("id", productId)
      .eq("seller_id", sellerId);

    if (error) throw new Error(`Failed to archive product: ${error.message}`);
  }

  async deleteProduct(sellerId: string, productId: string): Promise<void> {
    // Soft delete by setting is_archived = true & is_published = false to preserve historical order integrity
    const { error } = await this.supabase
      .from("products")
      .update({ is_archived: true, is_published: false })
      .eq("id", productId)
      .eq("seller_id", sellerId);

    if (error) throw new Error(`Failed to delete product: ${error.message}`);
  }
}
