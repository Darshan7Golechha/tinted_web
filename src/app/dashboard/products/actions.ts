"use server";

import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { CreateProductUseCase } from "@/application/products/use-cases/create-product-use-case";
import { UpdateProductUseCase } from "@/application/products/use-cases/update-product-use-case";
import { ListSellerProductsUseCase } from "@/application/products/use-cases/list-seller-products-use-case";
import { GetProductUseCase } from "@/application/products/use-cases/get-product-use-case";
import { CreateProductInput, UpdateProductInput } from "@/domain/products/entities/product";
import { assertCanPublish, KYCNotApprovedError } from "@/domain/products/services/ProductPublishService";
import { revalidatePath } from "next/cache";

interface ProductActionsSupabaseClient {
  rpc(
    fn: "check_and_increment_product_count",
    args: { p_seller_id: string }
  ): Promise<{ data: boolean | null; error: { message: string } | null }>;
  from(table: "product_notify_me"): {
    upsert(values: {
      product_id: string;
      buyer_id: string | null;
      email: string;
    }): Promise<{ error: { message: string } | null }>;
  };
}

// ─── Rate limiting ────────────────────────────────────────────────────────────

async function enforceRateLimit(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>, sellerId: string): Promise<void> {
  const { data, error } = await (supabase as unknown as ProductActionsSupabaseClient).rpc("check_and_increment_product_count", {
    p_seller_id: sellerId,
  });

  if (error) {
    // If the RPC doesn't exist yet, fail open with a warning.
    console.warn("[RateLimit] RPC error — failing open:", error.message);
    return;
  }

  if (data === false) {
    throw new Error("Daily product limit reached. You can create up to 20 products per day.");
  }
}

// ─── Create ───────────────────────────────────────────────────────────────────

export async function createProductAction(data: CreateProductInput) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");

    // KYC gate
    try {
      await assertCanPublish(supabase, user.id);
    } catch (e) {
      if (e instanceof KYCNotApprovedError) return { success: false, error: e.message };
      throw e;
    }

    // Rate limit — atomic, no race condition
    await enforceRateLimit(supabase, user.id);

    const repository = new SupabaseProductRepository(supabase);
    const useCase = new CreateProductUseCase(repository);
    const product = await useCase.execute(user.id, "approved", data);

    revalidatePath("/dashboard/products");
    return { success: true, product };
  } catch (error: any) {
    console.error("[CreateProduct]", error.message);
    return { success: false, error: error.message };
  }
}

// ─── Update ───────────────────────────────────────────────────────────────────

export async function updateProductAction(productId: string, data: UpdateProductInput) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");

    const repository = new SupabaseProductRepository(supabase);
    const useCase = new UpdateProductUseCase(repository);
    const product = await useCase.execute(user.id, productId, data);

    revalidatePath("/dashboard/products");
    revalidatePath(`/dashboard/products/${productId}/edit`);
    return { success: true, product };
  } catch (error: any) {
    console.error("[UpdateProduct]", error.message, error.details ? JSON.stringify(error.details) : "");
    const errorDetailsStr = error.details ? `: ${JSON.stringify(error.details)}` : "";
    return { success: false, error: `${error.message}${errorDetailsStr}` };
  }
}

// ─── Publish toggle ───────────────────────────────────────────────────────────

export async function togglePublishAction(productId: string, publish: boolean) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");

    if (publish) {
      try {
        await assertCanPublish(supabase, user.id);
      } catch (e) {
        if (e instanceof KYCNotApprovedError) return { success: false, error: e.message };
        throw e;
      }
    }

    const { error } = await supabase
      .from("products")
      .update({ is_published: publish })
      .eq("id", productId)
      .eq("seller_id", user.id); // ensures seller can only toggle own products

    if (error) throw new Error(error.message);

    revalidatePath("/dashboard/products");
    return { success: true };
  } catch (error: any) {
    console.error("[TogglePublish]", error.message);
    return { success: false, error: error.message };
  }
}

// ─── Archive ──────────────────────────────────────────────────────────────────

export async function archiveProductAction(productId: string) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");

    const { error } = await supabase
      .from("products")
      .update({ is_archived: true, is_published: false })
      .eq("id", productId)
      .eq("seller_id", user.id);

    if (error) throw new Error(error.message);

    revalidatePath("/dashboard/products");
    return { success: true };
  } catch (error: any) {
    console.error("[ArchiveProduct]", error.message);
    return { success: false, error: error.message };
  }
}

// ─── Active orders check (for price change warning) ───────────────────────────

export async function getActiveOrderCountForProduct(productId: string): Promise<number> {
  try {
    const supabase = await createServerSupabaseClient();
    const { count, error } = await supabase
      .from("order_items")
      .select("id, orders!inner(status)", { count: "exact", head: true })
      .eq("product_id", productId)
      .in("orders.status", ["pending", "paid"]);

    if (error) return 0; // order_items table may not exist yet — fail open
    return count ?? 0;
  } catch {
    return 0;
  }
}

// ─── Notify me ────────────────────────────────────────────────────────────────

export async function notifyMeAction(productId: string, email: string) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await (supabase as unknown as ProductActionsSupabaseClient)
      .from("product_notify_me")
      .upsert({
        product_id: productId,
        buyer_id: user?.id ?? null,
        email: email.toLowerCase().trim(),
      });

    if (error) throw new Error(error.message);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ─── Read ─────────────────────────────────────────────────────────────────────

export async function getProductsBySellerAction() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");

    const repository = new SupabaseProductRepository(supabase);
    const useCase = new ListSellerProductsUseCase(repository);
    const products = await useCase.execute(user.id);
    return { success: true, products };
  } catch (error: any) {
    console.error("[GetProducts]", error.message);
    return { success: false, error: error.message };
  }
}

export async function getProductByIdAction(productId: string) {
  try {
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseProductRepository(supabase);
    const useCase = new GetProductUseCase(repository);
    const product = await useCase.execute(productId);
    return { success: true, product };
  } catch (error: any) {
    console.error("[GetProduct]", error.message);
    return { success: false, error: error.message };
  }
}
