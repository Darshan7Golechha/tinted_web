import { Navbar } from "@/presentation/components/layout/navbar";
import { Footer } from "@/presentation/components/layout/footer";
import { GiftFinderWidget } from "@/presentation/components/layout/GiftFinderWidget";
import Script from "next/script";

export default function DiscoveryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen overflow-x-hidden">
      <Navbar />
      <main className="flex-grow">
        {children}
      </main>
      <GiftFinderWidget />
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Footer />
    </div>
  );
}

