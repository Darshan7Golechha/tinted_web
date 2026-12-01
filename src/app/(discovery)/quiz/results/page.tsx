"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  Gift, 
  Sparkles, 
  ArrowLeft, 
  RotateCcw, 
  Package, 
  ChevronRight
} from "lucide-react";
import Link from "next/link";
import { Product } from "@/domain/products/entities/product";

function QuizResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const recipient = searchParams.get("recipient") || "";
  const occasion = searchParams.get("occasion") || "";
  const budget = searchParams.get("budget") || "";
  const preference = searchParams.get("preference") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingStep, setLoadingStep] = useState(0);

  // Loading animation messages
  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % 3);
    }, 2000);
    return () => clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    async function fetchResults() {
      try {
        setLoading(true);
        setError(null);

        if (!recipient || !occasion || !budget || !preference) {
          throw new Error("Missing answers to generate recommendations. Please complete the quiz.");
        }

        const res = await fetch("/api/quiz/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            recipient,
            occasion,
            budget,
            preference,
          }),
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "Failed to generate recommendations");
        }

        const data = await res.json();
        setExplanation(data.explanation);
        setProducts(data.products || []);
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred");
      } finally {
        setLoading(false);
      }
    }

    fetchResults();
  }, [recipient, occasion, budget, preference]);

  if (loading) {
    const loadingTexts = [
      "Analyzing your gift preferences...",
      "Curating artisan products for you...",
      "Applying budget and preference filters...",
    ];

    return (
      <div className="py-24 px-4 min-h-[70vh] flex flex-col items-center justify-center text-center">
        <div className="relative mb-8">
          <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" />
          <div className="relative p-6 rounded-full bg-primary/10 border border-primary/20 text-primary">
            <Gift className="w-12 h-12 animate-bounce" />
          </div>
        </div>
        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight font-outfit mb-3">
          Curating Your Custom Gift Guide
        </h2>
        <p className="text-gray-500 text-sm max-w-sm h-6 transition-all duration-300">
          {loadingTexts[loadingStep]}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-24 px-4 min-h-[70vh] flex flex-col items-center justify-center text-center">
        <div className="p-4 rounded-full bg-red-50 border border-red-100 text-red-500 mb-6">
          <RotateCcw className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight font-outfit mb-3">
          Could Not Load Recommendations
        </h2>
        <p className="text-gray-500 text-sm max-w-md mb-8">
          {error}
        </p>
        <button
          onClick={() => router.push("/quiz")}
          className="inline-flex items-center px-6 py-3 rounded-xl bg-primary text-white font-bold hover:opacity-95 shadow-md shadow-primary/10 active:scale-95 transition-all"
        >
          <RotateCcw className="w-4 h-4 mr-2" />
          Restart Quiz
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Back button & title */}
      <div className="mb-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link 
            href="/quiz" 
            className="inline-flex items-center text-sm font-bold text-gray-500 hover:text-primary mb-3 group transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-0.5 transition-transform" />
            Back to Quiz
          </Link>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 font-outfit tracking-tight">
            Artisan Gift Recommendations
          </h1>
        </div>
        <button
          onClick={() => router.push("/quiz")}
          className="inline-flex items-center px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50 active:scale-95 transition-all"
        >
          <RotateCcw className="w-4 h-4 mr-2" />
          Retake Quiz
        </button>
      </div>

      {/* Explanation Banner */}
      <div className="bg-gradient-to-r from-primary/10 via-purple-600/5 to-transparent border border-primary/10 rounded-2xl p-6 md:p-8 mb-12 flex items-start md:items-center">
        <div className="p-3.5 rounded-xl bg-white shadow-sm border border-primary/10 mr-5 text-primary shrink-0 hidden md:block">
          <Sparkles className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <span className="text-[10px] md:text-xs font-bold text-primary uppercase tracking-widest bg-primary/10 px-2.5 py-1 rounded-full">
            AI Gift Curation
          </span>
          <p className="text-lg md:text-xl font-bold text-gray-900 mt-2 font-outfit leading-snug">
            We&apos;re showing you {explanation}
          </p>
        </div>
      </div>

      {/* Main Results Grid */}
      {products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {products.map((product) => (
            <Link 
              key={product.id} 
              href={`/products/${product.id}`} 
              className="group flex flex-col h-full bg-white border border-gray-100 hover:border-gray-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300"
            >
              {/* Product Image Panel */}
              <div className="aspect-[4/5] relative bg-gray-50 overflow-hidden">
                {product.thumbnail_url ? (
                  <img 
                    src={product.thumbnail_url} 
                    alt={product.title} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-gray-300">
                    <Package className="w-12 h-12 stroke-[1.5]" />
                  </div>
                )}
                
                {product.discounted_price && (
                  <div className="absolute top-4 left-4 bg-red-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Sale
                  </div>
                )}

                {product.personalisation_instructions && (
                  <div className="absolute top-4 right-4 bg-primary text-white text-[9px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider shadow-sm">
                    Customizable
                  </div>
                )}
              </div>

              {/* Product Info Panel */}
              <div className="p-5 flex flex-col flex-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  {product.category}
                </span>
                
                <h3 className="font-bold text-gray-900 group-hover:text-primary transition-colors text-base mt-1.5 mb-1 line-clamp-2 leading-snug">
                  {product.title}
                </h3>

                <p className="text-gray-500 text-xs line-clamp-2 leading-relaxed mb-4">
                  {product.description}
                </p>

                {/* Tags if present */}
                {product.occasion_tags && product.occasion_tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-4 mt-auto">
                    {product.occasion_tags.slice(0, 2).map((tag) => (
                      <span key={tag} className="text-[9px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Price and CTA */}
                <div className="flex items-center justify-between border-t border-gray-50 pt-4 mt-auto">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-extrabold text-lg text-gray-900">
                      ₹{product.price}
                    </span>
                    {product.discounted_price && (
                      <span className="text-xs text-gray-400 line-through">
                        ₹{product.discounted_price}
                      </span>
                    )}
                  </div>
                  <span className="p-2 rounded-xl bg-gray-50 text-gray-600 group-hover:bg-primary group-hover:text-white transition-all">
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-gray-50 border border-dashed rounded-3xl p-8 max-w-2xl mx-auto">
          <Gift className="w-12 h-12 text-gray-300 mx-auto mb-4 stroke-[1.5]" />
          <h3 className="text-xl font-bold text-gray-900">No items matched exactly</h3>
          <p className="text-gray-500 text-sm mt-2 max-w-md mx-auto">
            Our recommendation engine couldn&apos;t find perfect products matching these specific preferences.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => router.push("/quiz")}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-sm shadow-md hover:opacity-95 transition-all"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Retake Quiz
            </button>
            <Link
              href="/search"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 bg-white font-bold text-sm hover:bg-gray-50 transition-all"
            >
              Browse All Products
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuizResultsPage() {
  return (
    <Suspense fallback={
      <div className="py-24 px-4 min-h-[70vh] flex flex-col items-center justify-center text-center">
        <Gift className="w-12 h-12 text-primary animate-bounce mb-4" />
        <p className="text-gray-500 font-bold">Curating your custom gift guide...</p>
      </div>
    }>
      <QuizResultsContent />
    </Suspense>
  );
}
