import { CorporateNavbar } from "@/presentation/components/layout/corporate-navbar";
import Link from "next/link";

export default function CorporateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen bg-[#FAF7F2]">
      <CorporateNavbar />
      <main className="flex-grow">
        {children}
      </main>
      <footer className="bg-emerald-950 text-stone-300 border-t border-emerald-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Corporate</h3>
              <ul className="mt-4 space-y-2">
                <li><Link href="/corporate" className="text-sm text-stone-400 hover:text-white">Browse Gifts</Link></li>
                <li><Link href="/custom-requests/new?request_type=Corporate%20Gifts" className="text-sm text-stone-400 hover:text-white">Custom Enquiry</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Artisans</h3>
              <ul className="mt-4 space-y-2">
                <li><Link href="/dashboard" className="text-sm text-stone-400 hover:text-white">Seller Portal</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">About</h3>
              <ul className="mt-4 space-y-2">
                <li><Link href="/about" className="text-sm text-stone-400 hover:text-white">Our Story</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Legal</h3>
              <ul className="mt-4 space-y-2">
                <li><Link href="/privacy" className="text-sm text-stone-400 hover:text-white">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-t border-emerald-900 pt-8 flex items-center justify-between">
            <p className="text-sm text-stone-500">© 2026 Tinted Corporate. All rights reserved.</p>
            <span className="text-xs font-medium text-stone-500 font-sans">Made with ❤️ in India</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
