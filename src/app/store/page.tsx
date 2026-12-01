import Link from "next/link";
import { Button } from "@/presentation/components/ui/button";
import { EarningsCalculator } from "@/presentation/components/store/EarningsCalculator";
import { FAQAccordion } from "@/presentation/components/store/FAQAccordion";
import { DollarSign, Landmark, ShieldCheck, ShoppingBag, Award, Sparkles } from "lucide-react";

export const metadata = {
  title: "Sell Your Handcrafts — Tinted Seller Portal",
  description: "Join verified Indian artisans selling their creations on Tinted. Enjoy weekly payouts, 1% commission, and direct access to bulk buyers.",
};

export default function SellerLandingPage() {
  const testimonials = [
    {
      name: "Ramesh Kumar",
      craft: "Blue Pottery Specialist",
      city: "Jaipur, Rajasthan",
      quote: "Tinted changed how I sell my pottery. The 1% commission means I keep almost all of my earnings, and my payments arrive reliably every Monday.",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150",
    },
    {
      name: "Priya Sharma",
      craft: "Handloom Weaving & Textiles",
      city: "Varanasi, Uttar Pradesh",
      quote: "The dedicated seller dashboard makes uploading my products simple. Being able to chat directly with buyers is fantastic for custom orders.",
      image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150",
    },
    {
      name: "Anand Viswanathan",
      craft: "Bespoke Wood Carving",
      city: "Mysuru, Karnataka",
      quote: "Managing bulk inquiries from corporate clients was a challenge until Tinted. Their GST invoicing system automates the paperwork for me.",
      image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150",
    },
  ];

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative bg-slate-900 text-white py-24 md:py-32 overflow-hidden">
        {/* Background Image Overlay */}
        <div className="absolute inset-0 z-0 opacity-20">
          <img
            src="https://images.unsplash.com/photo-1459749411177-042180ce673c?auto=format&fit=crop&q=80&w=1600"
            alt="Artisan workspace"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-950/80 to-transparent z-10" />

        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 px-3 py-1 rounded-full text-xs font-semibold text-white/90">
            <Sparkles className="h-3.5 w-3.5 text-yellow-400" />
            <span>Tinted for Indian Artisans</span>
          </div>
          <h1 className="font-display text-4xl md:text-6xl font-bold leading-tight tracking-tight max-w-3xl mx-auto">
            Turn Your Craft Into a Thriving Business
          </h1>
          <p className="text-base md:text-lg text-white/80 max-w-lg mx-auto leading-relaxed">
            Join verified Indian artisans selling their handcrafted items directly to millions of appreciative buyers nationwide.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-2">
            <Link href="/store/signup" className="w-full sm:w-auto">
              <Button size="lg" className="w-full bg-primary text-white hover:bg-primary/95 font-bold h-12 px-8 text-base rounded-xl">
                Apply to Sell
              </Button>
            </Link>
            <Link href="/store/login" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full bg-transparent text-white border-white/20 hover:bg-white/10 hover:text-white font-bold h-12 px-8 text-base rounded-xl">
                Seller Login →
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center border bg-white rounded-2xl p-8 shadow-sm">
          <div>
            <p className="text-2xl md:text-3xl font-bold text-primary font-display">500+</p>
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-1">Verified Artisans</p>
          </div>
          <div className="border-l border-gray-100 pl-4">
            <p className="text-2xl md:text-3xl font-bold text-primary font-display">₹2Cr+</p>
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-1">Paid Out to Date</p>
          </div>
          <div className="border-l border-gray-100 pl-4">
            <p className="text-2xl md:text-3xl font-bold text-primary font-display">1%</p>
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-1">Commission Only</p>
          </div>
          <div className="border-l border-gray-100 pl-4">
            <p className="text-2xl md:text-3xl font-bold text-primary font-display">Weekly</p>
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-1">Bank Payouts</p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 font-display">How It Works</h2>
          <p className="text-sm text-gray-500">Getting started is simple, transparent, and completely free.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-stone-50 border rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary font-bold text-lg">
              1
            </div>
            <h3 className="font-bold text-gray-900">List Your Products</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Upload photos, add descriptions, specify pricing, and publish your unique creations for free in under five minutes.
            </p>
          </div>
          <div className="bg-stone-50 border rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary font-bold text-lg">
              2
            </div>
            <h3 className="font-bold text-gray-900">Receive Orders</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Accept orders directly from buyers, process custom orders via direct messaging, and manage shipments easily.
            </p>
          </div>
          <div className="bg-stone-50 border rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary font-bold text-lg">
              3
            </div>
            <h3 className="font-bold text-gray-900">Get Paid</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Receive your earnings directly deposited into your bank account every Monday with fully automated GST receipts.
            </p>
          </div>
        </div>
      </section>

      {/* Why Tinted */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 font-display">Why Artisans Choose Tinted</h2>
          <p className="text-sm text-gray-500">We build premium infrastructure specifically tailored for handmade craft creators.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="bg-white border rounded-2xl p-6 shadow-sm flex gap-4">
            <div className="bg-primary/10 p-3 rounded-xl text-primary h-fit">
              <DollarSign className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-gray-900 text-sm">1% Platform Commission</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                No setup fees or listing costs. We only take a flat 1% commission on completed sales so you keep maximum earnings.
              </p>
            </div>
          </div>

          <div className="bg-white border rounded-2xl p-6 shadow-sm flex gap-4">
            <div className="bg-primary/10 p-3 rounded-xl text-primary h-fit">
              <Landmark className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-gray-900 text-sm">Weekly Bank Payouts</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Skip long payment cycles. Your earnings are cleared and deposited straight into your bank account every single Monday.
              </p>
            </div>
          </div>

          <div className="bg-white border rounded-2xl p-6 shadow-sm flex gap-4">
            <div className="bg-primary/10 p-3 rounded-xl text-primary h-fit">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-gray-900 text-sm">GST Invoice Generation</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Automated tax invoice processing helps keep you compliant with zero manual overhead or calculation effort.
              </p>
            </div>
          </div>

          <div className="bg-white border rounded-2xl p-6 shadow-sm flex gap-4">
            <div className="bg-primary/10 p-3 rounded-xl text-primary h-fit">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-gray-900 text-sm">Verified Buyer Base</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Connect directly with corporate clients, bulk buyers, and premium gift seekers looking for authentic craft items.
              </p>
            </div>
          </div>

          <div className="bg-white border rounded-2xl p-6 shadow-sm flex gap-4">
            <div className="bg-primary/10 p-3 rounded-xl text-primary h-fit">
              <Award className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-gray-900 text-sm">Dedicated Dashboard</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Track your store views, revenue, active order statuses, and performance insights through an intuitive artisan panel.
              </p>
            </div>
          </div>

          <div className="bg-white border rounded-2xl p-6 shadow-sm flex gap-4">
            <div className="bg-primary/10 p-3 rounded-xl text-primary h-fit">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-gray-900 text-sm">Custom Orders & Chat</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Engage buyers directly using built-in chat messaging to discuss customized materials, sizing, and pricing models.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Earnings Calculator Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <EarningsCalculator />
      </section>

      {/* Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 font-display">Success Stories</h2>
          <p className="text-sm text-gray-500">Hear from independent artisans currently growing their business on Tinted.</p>
        </div>
        {/* Stacks vertically on mobile, 3 cols on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((test, index) => (
            <div key={index} className="bg-stone-50 border border-stone-100 rounded-2xl p-6 flex flex-col justify-between">
              <p className="text-xs md:text-sm text-gray-600 italic leading-relaxed">
                "{test.quote}"
              </p>
              <div className="flex items-center gap-4 mt-6 pt-4 border-t border-gray-200/50">
                <img
                  src={test.image}
                  alt={test.name}
                  className="w-10 h-10 rounded-full object-cover shrink-0"
                />
                <div>
                  <h4 className="font-bold text-sm text-gray-900">{test.name}</h4>
                  <p className="text-[10px] font-semibold text-primary">{test.craft}</p>
                  <p className="text-[9px] text-gray-400 font-medium">{test.city}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 font-display">Frequently Asked Questions</h2>
          <p className="text-sm text-gray-500">Clear answers to help you navigate your store setup and selling policies.</p>
        </div>
        <FAQAccordion />
      </section>

      {/* Final CTA */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="bg-primary rounded-3xl p-10 md:p-12 text-center text-white space-y-6">
          <h2 className="text-3xl font-display font-bold">Ready to Start Selling?</h2>
          <p className="text-sm md:text-base text-white/80 max-w-md mx-auto leading-relaxed">
            Create your artisan store now, complete your KYC verification steps, and list your first product today.
          </p>
          <div className="pt-2">
            <Link href="/store/signup">
              <Button size="lg" className="bg-white text-primary hover:bg-gray-150 font-bold px-10 py-3.5 rounded-xl text-base shadow-sm">
                Apply to Sell on Tinted
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
