import { Metadata } from "next";
import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseWishlistRepository } from "@/infrastructure/wishlist/supabase-wishlist-repository";
import { GetSharedGiftList } from "@/application/wishlist/use-cases/GetSharedGiftList";
import GiftListClient from "./GiftListClient";

interface Props {
  params: Promise<{
    token: string;
  }>;
}

// Server-side helper to fetch shared gift list data
async function getGiftListData(token: string) {
  try {
    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseWishlistRepository(supabase);
    const getSharedGiftListUseCase = new GetSharedGiftList(repository);
    return await getSharedGiftListUseCase.execute({ shareToken: token });
  } catch (err) {
    console.error("Error fetching shared gift list data:", err);
    return null;
  }
}

// SEO & Social Sharing Open Graph dynamic generation
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const data = await getGiftListData(token);

  if (!data) {
    return {
      title: "Gift List Not Found | Tinted",
    };
  }

  const firstProduct = data.items[0]?.product;
  const ogImage = firstProduct?.images?.[0] || "/logo-og.png"; // Fallback to logo if empty

  return {
    title: `${data.wishlist.name} | Tinted Gift List`,
    description: `Check out this public gift list on Tinted - India's handmade & artisan gift marketplace.`,
    openGraph: {
      title: `${data.wishlist.name} | Tinted Gift List`,
      description: `Check out this public gift list on Tinted - India's handmade & artisan gift marketplace.`,
      images: [
        {
          url: ogImage,
          width: 800,
          height: 600,
          alt: data.wishlist.name,
        },
      ],
    },
  };
}

export default async function SharedGiftListPage({ params }: Props) {
  const { token } = await params;
  const data = await getGiftListData(token);

  if (!data) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50/50">
      <div className="max-w-5xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <GiftListClient wishlist={data.wishlist} items={data.items} />
      </div>
    </div>
  );
}
