import type { Metadata } from "next";
import { Inter, Outfit, Playfair_Display } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { ToastContainer } from "@/presentation/components/ui/ToastContainer";
import { GlobalNavigationLoader } from "@/presentation/components/common/GlobalNavigationLoader";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Tinted — India's Handmade Gift Marketplace",
    template: "%s | Tinted",
  },
  description:
    "Discover unique handmade gifts from artisan sellers across India. Personalised, eco-friendly, and crafted with love.",
  keywords: [
    "handmade gifts",
    "artisan marketplace",
    "personalized gifts India",
    "handcrafted",
    "custom gifts",
    "Diwali gifts",
    "wedding gifts",
    "corporate gifting",
  ],
  authors: [{ name: "Tinted" }],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://tinted.in",
    siteName: "Tinted",
    title: "Tinted — India's Handmade Gift Marketplace",
    description:
      "Discover unique handmade gifts from artisan sellers across India.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tinted — India's Handmade Gift Marketplace",
    description:
      "Discover unique handmade gifts from artisan sellers across India.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${outfit.variable} ${playfair.variable} font-sans antialiased`}>
        <Suspense fallback={null}>
          <GlobalNavigationLoader />
        </Suspense>
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}
