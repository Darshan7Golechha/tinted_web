import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MapPin, ShieldCheck, BadgeCheck, Package2, Star, Truck } from "lucide-react";
import StorefrontTabs from "@/app/shop/[slug]/StorefrontTabs";
import CatalogDownloadButton from "@/app/shop/[slug]/CatalogDownloadButton";
import MessageArtisanButton from "@/presentation/components/chat/MessageArtisanButton";

interface Props {
  params: Promise<{ slug: string }>;
}

async function getStorefrontData(slug: string) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(list: any) {
          try { list.forEach(({ name, value, options }: any) => cookieStore.set(name, value, options)); }
          catch {}
        },
      },
    }
  );

  // Fetch seller profile by slug
  const { data: sellerProfile, error: spError } = await supabase
    .from("seller_profiles")
    .select(`
      id, store_name, store_slug, bio, cover_photo_url,
      city, state, specialization_tags, is_verified,
      verification_expires_at, response_rate, avg_response_hours,
      fulfilment_rate, total_sales, is_bulk_ready, created_at
    `)
    .eq("store_slug", slug)
    .single();

  if (spError || !sellerProfile) return null;

  // Fetch base profile (avatar, name)
  const { data: baseProfile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", sellerProfile.id)
    .single();

  // Fetch published products (first page, 12)
  const { data: products } = await supabase
    .from("products")
    .select("id, title, price, discounted_price, thumbnail_url, category")
    .eq("seller_id", sellerProfile.id)
    .eq("is_published", true)
    .eq("is_archived", false)
    .order("created_at", { ascending: false })
    .limit(12);

  // Fetch seller catalogs
  const { data: catalogs } = await supabase
    .from("seller_catalogs")
    .select("id, name, cover_image_url")
    .eq("seller_id", sellerProfile.id)
    .order("created_at", { ascending: false });

  // Active viewer's auth status (for catalog gate)
  const { data: { user } } = await supabase.auth.getUser();

  // Verified badge: check is_verified AND not expired
  const isVerifiedActive =
    !!(sellerProfile.is_verified &&
    (!sellerProfile.verification_expires_at ||
      new Date(sellerProfile.verification_expires_at) > new Date()));

  return {
    seller: sellerProfile,
    base: baseProfile,
    products: products ?? [],
    catalogs: catalogs ?? [],
    isAuthenticated: !!user,
    user,
    isVerifiedActive,
    memberSince: new Date(sellerProfile.created_at).getFullYear(),
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getStorefrontData(slug);
  if (!data) return { title: "Store not found — Tinted" };

  const { seller } = data;
  const description = seller.bio
    ? seller.bio.slice(0, 160)
    : `Shop handmade products from ${seller.store_name} on Tinted.`;

  return {
    title: `${seller.store_name} — Handmade on Tinted`,
    description,
    openGraph: {
      title: seller.store_name,
      description,
      images: seller.cover_photo_url ? [{ url: seller.cover_photo_url }] : [],
    },
  };
}

export default async function StorefrontPage({ params }: Props) {
  const { slug } = await params;
  const data = await getStorefrontData(slug);
  if (!data) notFound();

  const { seller, base, products, catalogs, isAuthenticated, user, isVerifiedActive, memberSince } = data;

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* Cover photo banner */}
      <div className="relative h-60 md:h-80 w-full bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 overflow-hidden">
        {seller.cover_photo_url ? (
          <Image
            src={seller.cover_photo_url}
            alt={`${seller.store_name} cover`}
            fill
            className="object-cover opacity-85"
            priority
          />
        ) : (
          <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:16px_16px]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        
        {/* Trust banner badge overlay */}
        <div className="absolute top-4 right-4 hidden md:flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 px-3.5 py-1.5 rounded-full text-white text-xs font-semibold shadow-md">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Direct from Artisan Studio</span>
        </div>
      </div>

      {/* Header Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="relative mb-8 flex flex-col sm:flex-row justify-between items-center sm:items-end gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 min-w-0 w-full">
            {/* Avatar */}
            <div className="relative -mt-16 sm:-mt-20 w-28 h-28 sm:w-36 sm:h-36 rounded-3xl border-4 border-white bg-white shadow-xl overflow-hidden shrink-0 z-10">
              {base?.avatar_url ? (
                <Image src={base.avatar_url} alt={seller.store_name} fill className="object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                  <span className="text-4xl font-extrabold text-white">
                    {seller.store_name.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
            </div>

            {/* Name + badges */}
            <div className="pb-1 min-w-0 flex flex-col items-center sm:items-start text-center sm:text-left">
              <div className="flex flex-col sm:flex-row items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-gray-900 tracking-tight">{seller.store_name}</h1>
                <div className="flex items-center gap-2 mt-1 sm:mt-0">
                  {isVerifiedActive && (
                    <span className="inline-flex items-center gap-1 bg-indigo-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Verified Artisan
                    </span>
                  )}
                  {seller.is_bulk_ready && (
                    <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                      <Package2 className="w-3.5 h-3.5" />
                      Bulk Orders Ready
                    </span>
                  )}
                </div>
              </div>
              {(seller.city || seller.state) && (
                <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1.5 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-indigo-500" />
                  Based in {[seller.city, seller.state].filter(Boolean).join(", ")}
                </p>
              )}
            </div>
          </div>

          <div className="pb-1 flex-shrink-0 w-full sm:w-auto flex justify-center sm:justify-end">
            <MessageArtisanButton
              sellerId={seller.id}
              storeName={seller.store_name}
              isAuthenticated={isAuthenticated}
              currentUserId={user?.id || null}
            />
          </div>
        </div>

        {/* Tabs: Products | About | Catalog */}
        <StorefrontTabs
          products={products}
          seller={seller}
          specialisationTags={seller.specialization_tags ?? []}
          bio={seller.bio}
          city={seller.city}
          state={seller.state}
          avgResponseHours={seller.avg_response_hours}
          responseRate={seller.response_rate}
          fulfilmentRate={seller.fulfilment_rate}
          memberSince={memberSince}
          isVerifiedActive={isVerifiedActive}
          isBulkReady={seller.is_bulk_ready}
          hasCatalogs={catalogs.length > 0}
        >
          {/* Catalog tab content — rendered server-side */}
          {catalogs.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {catalogs.map((catalog) => (
                <div
                  key={catalog.id}
                  className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm"
                >
                  {/* Cover */}
                  <div className="relative aspect-[3/4] bg-gray-100">
                    {catalog.cover_image_url ? (
                      <Image
                        src={catalog.cover_image_url}
                        alt={catalog.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package2 className="w-10 h-10 text-gray-300" />
                      </div>
                    )}
                  </div>

                  {/* Name + download */}
                  <div className="p-3 space-y-2">
                    <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug">
                      {catalog.name}
                    </p>
                    {isAuthenticated ? (
                      <CatalogDownloadButton
                        catalogId={catalog.id}
                        catalogName={catalog.name}
                      />
                    ) : (
                      <Link
                        href="/login"
                        className="block w-full text-center bg-gray-900 text-white text-xs
                                   font-semibold py-2.5 rounded-xl hover:bg-gray-800 transition-colors
                                   uppercase tracking-wide"
                      >
                        Sign in to download
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
              <Package2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No catalogs uploaded yet.</p>
            </div>
          )}
        </StorefrontTabs>
      </div>
    </div>
  );
}
