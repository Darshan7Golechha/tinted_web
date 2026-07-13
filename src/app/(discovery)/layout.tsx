import { Navbar } from "@/presentation/components/layout/navbar";
import { GiftFinderWidget } from "@/presentation/components/layout/GiftFinderWidget";
import Script from "next/script";

export default function DiscoveryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-grow">
        {children}
      </main>
      <GiftFinderWidget />
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <footer className="bg-gray-50 border-t py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Shop</h3>
              <ul className="mt-4 space-y-2">
                <li><Link href="/search" className="text-sm text-gray-500 hover:text-primary">All Products</Link></li>
                <li><Link href="/search" className="text-sm text-gray-500 hover:text-primary">Shop All</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Sell</h3>
              <ul className="mt-4 space-y-2">
                <li><Link href="/dashboard" className="text-sm text-gray-500 hover:text-primary">Artisan Portal</Link></li>
                <li><Link href="/onboarding/seller" className="text-sm text-gray-500 hover:text-primary">How it works</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">About</h3>
              <ul className="mt-4 space-y-2">
                <li><Link href="/about" className="text-sm text-gray-500 hover:text-primary">Our Story</Link></li>
                <li><Link href="/impact" className="text-sm text-gray-500 hover:text-primary">Sustainability</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Legal</h3>
              <ul className="mt-4 space-y-2">
                <li><Link href="/privacy" className="text-sm text-gray-500 hover:text-primary">Privacy Policy</Link></li>
                <li><Link href="/terms" className="text-sm text-gray-500 hover:text-primary">Terms of Service</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-t pt-8 flex items-center justify-between">
            <p className="text-sm text-gray-400">© 2026 Tinted Marketplace. All rights reserved.</p>
            <div className="flex gap-6">
              <span className="text-xs font-medium text-gray-400">Made with ❤️ in India</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

import Link from "next/link";
