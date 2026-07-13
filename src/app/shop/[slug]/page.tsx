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
    <div className="min-h-screen bg-gray-50">
      {/* Cover photo */}
      <div className="relative h-52 md:h-72 w-full bg-gradient-to-br from-indigo-100 to-purple-100 overflow-hidden">
        {seller.cover_photo_url && (
          <Image
            src={seller.cover_photo_url}
            alt={`${seller.store_name} cover`}
            fill
            className="object-cover"
            priority
          />
        )}
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Header */}
      <div className="max-w-5xl mx-auto px-4">
        <div className="relative mb-6 flex flex-col md:flex-row justify-between items-start md:items-end gap-5">
          <div className="flex items-end gap-5 min-w-0">
            {/* Avatar */}
            <div className="relative -mt-16 w-28 h-28 rounded-2xl border-4 border-white bg-white shadow-lg overflow-hidden shrink-0 z-10">
              {base?.avatar_url ? (
                <Image src={base.avatar_url} alt={seller.store_name} fill className="object-cover" />
              ) : (
                <div className="w-full h-full bg-indigo-50 flex items-center justify-center">
                  <span className="text-3xl font-bold text-indigo-400">
                    {seller.store_name.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
            </div>

            {/* Name + badges */}
            <div className="pb-2 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-gray-900 truncate">{seller.store_name}</h1>
                {isVerifiedActive && (
                  <span className="inline-flex items-center gap-1 bg-indigo-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Verified
                  </span>
                )}
                {seller.is_bulk_ready && (
                  <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-semibold px-2.5 py-1 rounded-full">
                    <Package2 className="w-3 h-3" />
                    Bulk Ready
                  </span>
                )}
              </div>
              {(seller.city || seller.state) && (
                <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  Based in {[seller.city, seller.state].filter(Boolean).join(", ")}
                </p>
              )}
            </div>
          </div>

          <div className="pb-2 flex-shrink-0 self-end md:self-auto w-full md:w-auto flex justify-end">
            <MessageArtisanButton
              sellerId={seller.id}
              storeName={seller.store_name}
              isAuthenticated={isAuthenticated}
              currentUserId={user?.id || null}
            />
          </div>
        </div>

        {/* Stats strip */}
        <div className="flex items-center gap-6 flex-wrap py-4 border-y border-gray-200 mb-6 text-sm text-gray-600">
          <div className="flex items-center gap-1.5">
            <Package2 className="w-4 h-4 text-gray-400" />
            <span><strong className="text-gray-900">{products.length}</strong> products</span>
          </div>
          {seller.total_sales > 0 && (
            <div className="flex items-center gap-1.5">
              <Star className="w-4 h-4 text-gray-400" />
              <span><strong className="text-gray-900">{seller.total_sales}</strong> sales</span>
            </div>
          )}
          {seller.response_rate != null && (
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-gray-400" />
              <span>Responds to <strong className="text-gray-900">{seller.response_rate}%</strong> of messages</span>
            </div>
          )}
          {seller.fulfilment_rate != null && (
            <div className="flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-gray-400" />
              <span><strong className="text-gray-900">{seller.fulfilment_rate}%</strong> on-time fulfilment</span>
            </div>
          )}
          <div className="text-gray-400">
            Member since {memberSince}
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
