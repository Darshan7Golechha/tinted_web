"use client";

import { useState, useRef, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import {
  createProductAction,
  updateProductAction,
  getActiveOrderCountForProduct,
} from "@/app/dashboard/products/actions";
import {
  ALLOWED_PRODUCT_CATEGORIES,
  ALLOWED_OCCASION_TAGS,
  Product,
  ProductType,
} from "@/domain/products/entities/product";
import {
  UploadCloud, Plus, Trash2, Loader2, X,
  Video, AlertTriangle, ChevronUp, ChevronDown,
} from "lucide-react";
import Image from "next/image";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Variant {
  id?: string;
  variant_name: string;
  price_modifier: number;
  stock_status: "in_stock" | "out_of_stock";
  sort_order: number;
}

interface ProductFormProps {
  initialData?: Product;
}

// ─── Image upload slot ────────────────────────────────────────────────────────

function ImageSlot({
  url,
  index,
  onUpload,
  onRemove,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  uploading,
}: {
  url: string | null;
  index: number;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isFirst: boolean;
  isLast: boolean;
  uploading: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={() => !url && ref.current?.click()}
        className={`
          relative w-full aspect-square rounded-xl border-2 overflow-hidden
          flex items-center justify-center bg-gray-50 transition-colors
          ${url ? "border-gray-200 cursor-default" : "border-dashed border-gray-300 hover:border-indigo-400 cursor-pointer"}
        `}
      >
        {url ? (
          <Image src={url} alt={`Product image ${index + 1}`} fill className="object-cover" />
        ) : uploading ? (
          <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
        ) : (
          <div className="text-center">
            <UploadCloud className="w-6 h-6 text-gray-400 mx-auto mb-1" />
            <span className="text-xs text-gray-400">Add photo</span>
          </div>
        )}

        {/* First image badge */}
        {index === 0 && url && (
          <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[10px]
                           px-1.5 py-0.5 rounded font-medium">
            Cover
          </span>
        )}
      </button>

      {/* Controls overlay */}
      {url && (
        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {!isFirst && (
            <button
              type="button"
              onClick={onMoveUp}
              className="bg-white rounded-md p-0.5 shadow border border-gray-200 hover:bg-gray-50"
            >
              <ChevronUp className="w-3 h-3 text-gray-600" />
            </button>
          )}
          {!isLast && (
            <button
              type="button"
              onClick={onMoveDown}
              className="bg-white rounded-md p-0.5 shadow border border-gray-200 hover:bg-gray-50"
            >
              <ChevronDown className="w-3 h-3 text-gray-600" />
            </button>
          )}
          <button
            type="button"
            onClick={onRemove}
            className="bg-white rounded-md p-0.5 shadow border border-gray-200 hover:bg-red-50"
          >
            <X className="w-3 h-3 text-red-500" />
          </button>
        </div>
      )}

      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file) await onUpload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

// ─── Main form ────────────────────────────────────────────────────────────────

const STOCK_STATUS_OPTIONS = [
  { value: "in_stock",      label: "In Stock" },
  { value: "out_of_stock",  label: "Out of Stock" },
] as const;

export function ProductForm({ initialData }: ProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // ── Images ──────────────────────────────────────────────────────────────────
  const [images, setImages] = useState<(string | null)[]>(
    initialData?.images?.length
      ? initialData.images
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((img) => img.image_url)
      : [null, null, null, null]
  );
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  async function uploadImage(file: File, slotIndex: number) {
    setImageError(null);
    setUploadingSlot(slotIndex);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/product-image", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setImageError(json.error ?? "Upload failed.");
        return;
      }
      setImages((prev) => {
        const next = [...prev];
        next[slotIndex] = json.url;
        return next;
      });
    } catch {
      setImageError("Image upload failed. Please try again.");
    } finally {
      setUploadingSlot(null);
    }
  }

  function removeImage(index: number) {
    setImages((prev) => {
      const next = [...prev];
      next[index] = null;
      // Compact nulls to end
      const filled = next.filter(Boolean);
      const empty = next.filter((v) => !v);
      return [...filled, ...empty];
    });
  }

  function moveImage(from: number, to: number) {
    setImages((prev) => {
      const next = [...prev];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }

  const filledImages = images.filter(Boolean) as string[];
  const canAddMore = filledImages.length < 8;

  // Ensure we always show at least 4 slots (or up to 8)
  const displaySlots = Math.max(
    4,
    Math.min(8, filledImages.length + (canAddMore ? 1 : 0))
  );
  const slots = Array.from({ length: displaySlots }, (_, i) => images[i] ?? null);

  // ── Video ────────────────────────────────────────────────────────────────────
  const [videoUrl, setVideoUrl] = useState<string | null>(initialData?.video_url ?? null);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  async function uploadVideo(file: File) {
    setVideoError(null);
    if (file.size > 100 * 1024 * 1024) {
      setVideoError("Video must be under 100 MB.");
      return;
    }
    setVideoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/product-video", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) setVideoError(json.error ?? "Upload failed.");
      else setVideoUrl(json.url);
    } catch {
      setVideoError("Video upload failed. Please try again.");
    } finally {
      setVideoUploading(false);
    }
  }

  // ── Variants ─────────────────────────────────────────────────────────────────
  const [variantType, setVariantType] = useState<string>(
    initialData?.variants?.[0]?.variant_type ?? ""
  );
  const [variants, setVariants] = useState<Variant[]>(
    initialData?.variants?.map((v, i: number) => ({
      id: v.id,
      variant_name: v.variant_name,
      price_modifier: v.price_modifier ?? 0,
      stock_status: (v.stock_status as "in_stock" | "out_of_stock") ?? "in_stock",
      sort_order: i,
    })) ?? []
  );

  function addVariant() {
    setVariants((prev) => [
      ...prev,
      {
        variant_name: "",
        price_modifier: 0,
        stock_status: "in_stock",
        sort_order: prev.length,
      },
    ]);
  }

  function updateVariant(index: number, field: keyof Variant, value: string | number) {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v))
    );
  }

  function removeVariant(index: number) {
    setVariants((prev) =>
      prev.filter((_, i) => i !== index).map((v, i) => ({ ...v, sort_order: i }))
    );
  }

  // ── Occasion tags ─────────────────────────────────────────────────────────
  const [occasionTags, setOccasionTags] = useState<string[]>(
    initialData?.occasion_tags ?? []
  );

  function toggleTag(tag: string) {
    setOccasionTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  // ── Price change warning ──────────────────────────────────────────────────
  const [activeOrderCount, setActiveOrderCount] = useState(0);

  useEffect(() => {
    if (initialData?.id) {
      getActiveOrderCountForProduct(initialData.id).then(setActiveOrderCount);
    }
  }, [initialData?.id]);

  // ── Core fields ───────────────────────────────────────────────────────────
  const [formData, setFormData] = useState({
    title:                       initialData?.title ?? "",
    description:                 initialData?.description ?? "",
    price:                       initialData?.price?.toString() ?? "",
    discounted_price:            initialData?.discounted_price?.toString() ?? "",
    category:                    initialData?.category ?? ALLOWED_PRODUCT_CATEGORIES[0],
    product_type:                initialData?.product_type ?? "direct",
    moq:                         initialData?.moq?.toString() ?? "1",
    shipping_cost:               initialData?.shipping_cost?.toString() ?? "0",
    delivery_estimate:           initialData?.delivery_estimate ?? "",
    personalisation_instructions:initialData?.personalisation_instructions ?? "",
    gift_wrap_available:         initialData?.gift_wrap_available ?? false,
    gift_wrap_price:             initialData?.gift_wrap_price?.toString() ?? "0",
    accepts_branding:            initialData?.accepts_branding ?? false,
    accepts_bulk_orders:         initialData?.accepts_bulk_orders ?? false,
    min_bulk_quantity:           initialData?.min_bulk_quantity?.toString() ?? "10",
    bulk_pricing_note:           initialData?.bulk_pricing_note ?? "",
    production_lead_time_days:   initialData?.production_lead_time_days?.toString() ?? "7",
  });

  const [isCorporate, setIsCorporate] = useState(initialData?.is_corporate ?? false);
  const [corporateCategory, setCorporateCategory] = useState<string | null>(initialData?.corporate_category ?? null);

  // ── Submit ────────────────────────────────────────────────────────────────
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const productImages = filledImages.length > 0
      ? filledImages.map((url, i) => ({ image_url: url, sort_order: i }))
      : [];

    if (productImages.length === 0) {
      setError("Please upload at least one product image.");
      return;
    }

    const payload = {
      title:                        formData.title,
      description:                  formData.description,
      price:                        parseFloat(formData.price),
      discounted_price:             formData.discounted_price ? parseFloat(formData.discounted_price) : undefined,
      category:                     formData.category,
      product_type:                 formData.product_type as ProductType,
      moq:                          parseInt(formData.moq) || 1,
      shipping_cost:                parseFloat(formData.shipping_cost) || 0,
      delivery_estimate:            formData.delivery_estimate || undefined,
      personalisation_instructions: formData.personalisation_instructions || undefined,
      gift_wrap_available:          formData.gift_wrap_available,
      gift_wrap_price:              formData.gift_wrap_available
                                      ? parseFloat(formData.gift_wrap_price) || 0
                                      : 0,
      accepts_branding:             formData.accepts_branding,
      accepts_bulk_orders:          formData.accepts_bulk_orders,
      min_bulk_quantity:            formData.accepts_bulk_orders ? parseInt(formData.min_bulk_quantity) || 10 : 10,
      bulk_pricing_note:            formData.accepts_bulk_orders ? formData.bulk_pricing_note || null : null,
      production_lead_time_days:    formData.accepts_bulk_orders ? parseInt(formData.production_lead_time_days) || 7 : 7,
      is_corporate:                 isCorporate,
      corporate_category:           isCorporate && corporateCategory ? corporateCategory : null,
      images:                       productImages,
      video_url:                    videoUrl ?? undefined,
      occasion_tags:                occasionTags,
      is_published:                 true,
      variants:                     variants.map((v, i) => ({
                                      ...v,
                                      variant_type: variantType,
                                      sort_order: i,
                                    })),
    };

    startTransition(async () => {
      const result = initialData
        ? await updateProductAction(initialData.id, { ...payload, id: initialData.id })
        : await createProductAction(payload);

      if (result.success) {
        router.push("/dashboard/products");
        router.refresh();
      } else {
        setError(result.error ?? "Failed to save product.");
      }
    });
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm border border-red-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      {/* ── Section 1: Basic Details ─────────────────────────────────────── */}
      <section className="space-y-5">
        <h3 className="text-base font-semibold text-gray-900 border-b pb-2">Basic Details</h3>

        <div>
          <Label htmlFor="title">Product title <span className="text-red-500">*</span></Label>
          <Input
            id="title"
            required
            maxLength={100}
            placeholder="e.g. Handwoven Silk Scarf"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="description">Description <span className="text-red-500">*</span></Label>
          <textarea
            id="description"
            required
            rows={4}
            maxLength={2000}
            placeholder="Describe your product, materials, and what makes it special…"
            className="mt-1 flex w-full rounded-lg border border-input bg-background px-4 py-3 text-sm
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20
                       focus-visible:border-primary resize-none"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
          <p className="text-xs text-gray-400 mt-1 text-right">
            {formData.description.length}/2000
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="category">Category <span className="text-red-500">*</span></Label>
            <select
              id="category"
              className="mt-1 flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              {ALLOWED_PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="product_type">Product type <span className="text-red-500">*</span></Label>
            <select
              id="product_type"
              className="mt-1 flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
              value={formData.product_type}
              onChange={(e) => setFormData({ ...formData, product_type: e.target.value as ProductType })}
            >
              <option value="direct">Direct (Ready to ship)</option>
              <option value="custom">Custom (Personalised)</option>
              <option value="made_to_order">Made to Order</option>
            </select>
          </div>
        </div>

        {(formData.product_type === "custom" || formData.product_type === "made_to_order") && (
          <div>
            <Label htmlFor="personalisation_instructions">
              Personalisation instructions
            </Label>
            <Input
              id="personalisation_instructions"
              placeholder="e.g. Please provide the name to engrave"
              value={formData.personalisation_instructions}
              onChange={(e) =>
                setFormData({ ...formData, personalisation_instructions: e.target.value })
              }
              className="mt-1"
            />
            <p className="text-xs text-gray-400 mt-1">
              Shown to the buyer at checkout.
            </p>
          </div>
        )}
      </section>

      {/* ── Section 2: Pricing ───────────────────────────────────────────── */}
      <section className="space-y-5">
        <h3 className="text-base font-semibold text-gray-900 border-b pb-2">Pricing</h3>

        {/* Price change warning for edit mode */}
        {initialData && activeOrderCount > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex gap-2 text-sm text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              This product has <strong>{activeOrderCount}</strong> active{" "}
              {activeOrderCount === 1 ? "order" : "orders"} at the current price.
              Changing the price will not affect those orders.
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="price">Price (₹) <span className="text-red-500">*</span></Label>
            <Input
              id="price"
              type="number"
              required
              min="1"
              step="0.01"
              placeholder="999"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="discounted_price">
              Discounted price (₹){" "}
              <span className="text-gray-400 font-normal">(optional)</span>
            </Label>
            <Input
              id="discounted_price"
              type="number"
              min="1"
              step="0.01"
              placeholder="799"
              value={formData.discounted_price}
              onChange={(e) => setFormData({ ...formData, discounted_price: e.target.value })}
              className="mt-1"
            />
            {formData.discounted_price &&
              parseFloat(formData.discounted_price) >= parseFloat(formData.price || "0") && (
                <p className="text-xs text-red-500 mt-1">
                  Discounted price must be less than the base price.
                </p>
              )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="shipping_cost">Shipping (₹)</Label>
            <Input
              id="shipping_cost"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={formData.shipping_cost}
              onChange={(e) => setFormData({ ...formData, shipping_cost: e.target.value })}
              className="mt-1"
            />
            <p className="text-xs text-gray-400 mt-1">0 = Free shipping badge</p>
          </div>
          <div>
            <Label htmlFor="moq">Min. order qty</Label>
            <Input
              id="moq"
              type="number"
              min="1"
              placeholder="1"
              value={formData.moq}
              onChange={(e) => setFormData({ ...formData, moq: e.target.value })}
              className="mt-1"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="delivery_estimate">
            Delivery estimate{" "}
            <span className="text-gray-400 font-normal">(optional)</span>
          </Label>
          <Input
            id="delivery_estimate"
            placeholder="e.g. 5–7 business days"
            value={formData.delivery_estimate}
            onChange={(e) => setFormData({ ...formData, delivery_estimate: e.target.value })}
            className="mt-1"
          />
        </div>

        {/* Gift wrap */}
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            id="gift_wrap"
            checked={formData.gift_wrap_available}
            onChange={(e) =>
              setFormData({ ...formData, gift_wrap_available: e.target.checked })
            }
            className="mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <div className="flex-1">
            <label htmlFor="gift_wrap" className="text-sm font-medium text-gray-700 cursor-pointer">
              Offer gift wrapping
            </label>
            {formData.gift_wrap_available && (
              <div className="mt-2">
                <Label htmlFor="gift_wrap_price">Gift wrap price (₹ — 0 for free)</Label>
                <Input
                  id="gift_wrap_price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0"
                  value={formData.gift_wrap_price}
                  onChange={(e) => setFormData({ ...formData, gift_wrap_price: e.target.value })}
                  className="mt-1 max-w-[160px]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Bulk / branding */}
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="accepts_branding"
            checked={formData.accepts_branding}
            onChange={(e) => setFormData({ ...formData, accepts_branding: e.target.checked })}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label htmlFor="accepts_branding" className="text-sm font-medium text-gray-700 cursor-pointer">
            Accept branding requests (logo placement, custom packaging)
          </label>
        </div>
      </section>

      {/* ── Section 3: Media ─────────────────────────────────────────────── */}
      <section className="space-y-5">
        <div className="flex items-center justify-between border-b pb-2">
          <h3 className="text-base font-semibold text-gray-900">Photos</h3>
          <span className="text-xs text-gray-400">
            {filledImages.length}/8 · First photo is the cover
          </span>
        </div>

        {imageError && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{imageError}</p>
        )}

        <div className="grid grid-cols-4 gap-3">
          {slots.map((url, i) => (
            <ImageSlot
              key={i}
              index={i}
              url={url}
              uploading={uploadingSlot === i}
              onUpload={(file) => uploadImage(file, i)}
              onRemove={() => removeImage(i)}
              onMoveUp={() => moveImage(i, i - 1)}
              onMoveDown={() => moveImage(i, i + 1)}
              isFirst={i === 0}
              isLast={i === filledImages.length - 1}
            />
          ))}
        </div>

        <p className="text-xs text-gray-400">
          JPEG or PNG only. Max 10 MB each. Up to 8 photos.
        </p>

        {/* Video */}
        <div className="border-t pt-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-gray-900">
              Demo video{" "}
              <span className="font-normal text-gray-400">(optional, max 100 MB)</span>
            </h4>
            {videoUrl && (
              <button
                type="button"
                onClick={() => setVideoUrl(null)}
                className="text-xs text-red-500 hover:underline"
              >
                Remove
              </button>
            )}
          </div>

          {videoError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{videoError}</p>
          )}

          {videoUrl ? (
            <video
              src={videoUrl}
              controls
              className="w-full max-h-48 rounded-xl border border-gray-200 bg-black"
            />
          ) : (
            <button
              type="button"
              onClick={() => videoRef.current?.click()}
              disabled={videoUploading}
              className="w-full border-2 border-dashed border-gray-300 rounded-xl py-8
                         flex flex-col items-center gap-2 hover:border-indigo-400 transition-colors
                         disabled:cursor-wait"
            >
              {videoUploading ? (
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
              ) : (
                <>
                  <Video className="w-6 h-6 text-gray-400" />
                  <span className="text-sm text-gray-500">Upload a short demo video</span>
                  <span className="text-xs text-gray-400">MP4 or MOV</span>
                </>
              )}
            </button>
          )}
          <input
            ref={videoRef}
            type="file"
            accept="video/mp4,video/quicktime"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadVideo(file);
              e.target.value = "";
            }}
          />
        </div>
      </section>

      {/* ── Section 4: Occasion Tags ─────────────────────────────────────── */}
      <section className="space-y-4">
        <h3 className="text-base font-semibold text-gray-900 border-b pb-2">
          Occasion Tags{" "}
          <span className="text-sm font-normal text-gray-400">(optional)</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {ALLOWED_OCCASION_TAGS.map((tag) => {
            const active = occasionTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`
                  px-3 py-1.5 rounded-full text-xs font-medium border transition-colors
                  ${active
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-gray-600 border-gray-300 hover:border-indigo-400"}
                `}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Section 5: Variants ──────────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <h3 className="text-base font-semibold text-gray-900">
            Variants{" "}
            <span className="text-sm font-normal text-gray-400">(optional)</span>
          </h3>
          <Button type="button" variant="outline" size="sm" onClick={addVariant}>
            <Plus className="w-3.5 h-3.5 mr-1" />
            Add variant
          </Button>
        </div>

        {variants.length > 0 && (
          <div className="space-y-3">
            {/* Variant type label (shared across all options) */}
            <div>
              <Label htmlFor="variant_type">Variant type</Label>
              <Input
                id="variant_type"
                placeholder="e.g. Size, Colour, Material"
                value={variantType}
                onChange={(e) => setVariantType(e.target.value)}
                className="mt-1 max-w-[220px]"
              />
            </div>

            <div className="space-y-2">
              {variants.map((v, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[1fr,120px,140px,36px] gap-2 items-center
                             bg-gray-50 rounded-xl px-3 py-2"
                >
                  <Input
                    placeholder={`e.g. ${variantType || "Small"}`}
                    value={v.variant_name}
                    onChange={(e) => updateVariant(i, "variant_name", e.target.value)}
                    className="bg-white text-sm"
                  />
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                      ₹
                    </span>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0"
                      value={v.price_modifier}
                      onChange={(e) =>
                        updateVariant(i, "price_modifier", parseFloat(e.target.value) || 0)
                      }
                      className="bg-white text-sm pl-7"
                      title="Price modifier (positive adds to base price, negative subtracts)"
                    />
                  </div>
                  <select
                    value={v.stock_status}
                    onChange={(e) => updateVariant(i, "stock_status", e.target.value)}
                    className="h-11 rounded-lg border border-input bg-white px-2 text-sm
                               focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                  >
                    {STOCK_STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeVariant(i)}
                    className="h-9 w-9 flex items-center justify-center rounded-lg
                               hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400">
              Price modifier: positive = adds to base price, negative = subtracts.
            </p>
          </div>
        )}

        {variants.length === 0 && (
          <p className="text-sm text-gray-400">
            No variants — buyers purchase the product as-is.
          </p>
        )}
      </section>

      {/* ── Section 6: Corporate Gifting ─────────────────────────────────── */}
      <section className="space-y-5">
        <h3 className="text-base font-semibold text-gray-900 border-b pb-2">Corporate Gifting</h3>
        
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            id="is_corporate"
            checked={isCorporate}
            onChange={(e) => {
              setIsCorporate(e.target.checked);
              if (!e.target.checked) {
                setCorporateCategory(null);
              }
            }}
            className="mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <div className="flex-grow">
            <label htmlFor="is_corporate" className="text-sm font-medium text-gray-700 cursor-pointer">
              List this product as a Corporate Gifting item
            </label>
            <p className="text-xs text-gray-400 mt-0.5">
              Corporate items are displayed in the exclusive Corporate Gifting Catalog.
            </p>
          </div>
        </div>

        {isCorporate && (
          <div className="space-y-4 animate-in fade-in slide-in-from-top-1 duration-200">
            <div>
              <label htmlFor="corporate_category" className="block text-xs font-semibold text-gray-700 mb-1">
                Corporate Catalog Category
              </label>
              <select
                id="corporate_category"
                value={corporateCategory || ""}
                onChange={(e) => setCorporateCategory(e.target.value || null)}
                className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm
                           focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
              >
                <option value="">-- Select a Category --</option>
                <option value="Employee Welcome Kits">Employee Welcome Kits</option>
                <option value="Eco Friendly Gifts">Eco Friendly Gifts</option>
                <option value="Client Gifting">Client Gifting</option>
                <option value="Custom Swag">Custom Swag</option>
                <option value="Festive Bundles">Festive Bundles</option>
                <option value="Executive Gifts">Executive Gifts</option>
              </select>
            </div>
          </div>
        )}
      </section>

      {/* ── Section 7: Bulk Order Settings ───────────────────────────────── */}
      <section className="space-y-5">
        <h3 className="text-base font-semibold text-gray-900 border-b pb-2">Bulk Orders & Quotes</h3>
        
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            id="accepts_bulk_orders"
            checked={formData.accepts_bulk_orders}
            onChange={(e) => setFormData({ ...formData, accepts_bulk_orders: e.target.checked })}
            className="mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <div className="flex-grow">
            <label htmlFor="accepts_bulk_orders" className="text-sm font-medium text-gray-700 cursor-pointer">
              Accept Bulk Orders for this product
            </label>
            <p className="text-xs text-gray-400 mt-0.5">
              Enables the "Request Bulk Quote" CTA on the product detail page, allowing buyers to negotiate custom quotes with you.
            </p>
          </div>
        </div>

        {formData.accepts_bulk_orders && (
          <div className="space-y-4 pt-2 animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="min_bulk_quantity">Minimum Bulk Quantity</Label>
                <Input
                  id="min_bulk_quantity"
                  type="number"
                  min="1"
                  placeholder="10"
                  value={formData.min_bulk_quantity}
                  onChange={(e) => setFormData({ ...formData, min_bulk_quantity: e.target.value })}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="production_lead_time_days">Est. Production Lead Time (Days)</Label>
                <Input
                  id="production_lead_time_days"
                  type="number"
                  min="1"
                  placeholder="7"
                  value={formData.production_lead_time_days}
                  onChange={(e) => setFormData({ ...formData, production_lead_time_days: e.target.value })}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="bulk_pricing_note">
                Bulk / Tiered Pricing Note <span className="text-gray-400 font-normal">(optional)</span>
              </Label>
              <textarea
                id="bulk_pricing_note"
                rows={2}
                maxLength={500}
                placeholder="e.g. 10% off for 50+ units, custom packaging included for orders over 100 units..."
                className="mt-1 flex w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 resize-none"
                value={formData.bulk_pricing_note}
                onChange={(e) => setFormData({ ...formData, bulk_pricing_note: e.target.value })}
              />
            </div>
          </div>
        )}
      </section>

      {/* ── Submit ───────────────────────────────────────────────────────── */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button variant="outline" type="button" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending || uploadingSlot !== null || videoUploading}>
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving…
            </>
          ) : initialData ? (
            "Update product"
          ) : (
            "Post"
          )}
        </Button>
      </div>
    </form>
  );
}
