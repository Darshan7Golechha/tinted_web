import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SupabaseCartRepository } from "@/infrastructure/cart/supabase-cart-repository";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { GetCart } from "@/application/cart/use-cases/GetCart";
import CartClientPage from "./CartClientPage";

export const metadata = {
  title: "Shopping Cart — Tinted",
  description: "Review your items and proceed to checkout.",
};

export default async function CartPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: any[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {}
        },
      },
    }
  );

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    redirect("/login?redirect=/cart");
  }

  // Check if profile is active
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_active")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.is_active) {
    redirect("/suspended");
  }

  const cartRepository = new SupabaseCartRepository(supabase);
  const productRepository = new SupabaseProductRepository(supabase);
  const useCase = new GetCart(cartRepository, productRepository, supabase);

  const cartSummary = await useCase.execute(user.id);

  return <CartClientPage initialCart={cartSummary} />;
}
